#!/usr/bin/env node
/** Verify the packed artifact, bundled runtime and absence of private knowledge. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { list } from 'tar'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const manifest = JSON.parse(readFileSync(join(root, 'bin', 'nvim', 'manifest.json'), 'utf8'))
const toolsManifest = JSON.parse(readFileSync(join(root, 'bin', 'tools', 'manifest.json'), 'utf8'))
const lazygitManifest = JSON.parse(readFileSync(join(root, 'bin', 'lazygit', 'manifest.json'), 'utf8'))
const cache = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-npm-cache-'))

try {
  const raw = execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
    cwd: root,
    env: { ...process.env, npm_config_cache: cache, npm_config_update_notifier: 'false', npm_config_logs_dir: join(cache, 'logs') },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  })
  const parsed = JSON.parse(raw)
  const packed = Array.isArray(parsed) ? parsed[0] : Object.values(parsed)[0]
  assert.equal(packed.name, packageJson.name)
  assert.equal(packed.version, packageJson.version)
  assert.ok(packed.unpackedSize < 300 * 1024 * 1024, 'unexpected package growth')

  const files = new Map(packed.files.map((file) => [file.path, file]))
  for (const required of [
    'package.json', 'README.md', 'LICENSE', 'CHANGELOG.md', 'THIRD_PARTY_NOTICES.md',
    'cordis.patch.yml', 'assets/lazyvim-icon.png', 'assets/lazyvim-mark.png', 'assets/lazyvim_hero.jpeg',
    'assets/lazygit-mark.png',
    'assets/screenshots/co-editing.png', 'assets/screenshots/explaining-code.png', 'assets/screenshots/lazyvim-dashboard.png',
    'locale/en.json', 'locale/de.json',
    'docs/DETAIL.md', 'docs/DETAIL.de.md', 'lib/index.js', 'lib/client.js',
    'assets/fonts/JetBrainsMonoNerdFont-Regular.ttf',
    'LICENSES/jetbrains-mono-OFL.txt', 'LICENSES/nerd-fonts-OFL.txt',
    'LICENSES/lazygit-MIT.txt',
    'bin/nvim/manifest.json', 'bin/nvim/0.13.0/linux-x64/bin/nvim', 'bin/nvim/0.13.0/linux-arm64/bin/nvim',
    'bin/nvim/0.13.0/linux-x64/share/nvim/runtime/autoload/dist/vim.vim',
    'bin/nvim/0.13.0/linux-arm64/share/nvim/runtime/autoload/dist/vim.vim',
    'bin/nvim/0.13.0/linux-x64/share/nvim/runtime/pack/dist/opt/netrw/README.md',
    'bin/nvim/0.13.0/linux-arm64/share/nvim/runtime/pack/dist/opt/netrw/README.md',
    'LICENSES/dsh-lazygit-Apache-2.0.txt',
    'bin/tools/manifest.json', 'bin/tools/fzf/0.76.0/linux-x64/fzf', 'bin/tools/fzf/0.76.0/linux-arm64/fzf',
    'bin/tools/fd/10.5.2/linux-x64/fd', 'bin/tools/fd/10.5.2/linux-arm64/fd',
    'bin/tools/rust-analyzer/2026-12-21/linux-x64/rust-analyzer', 'bin/tools/rust-analyzer/2026-12-21/linux-arm64/rust-analyzer',
    'bin/lazygit/manifest.json', 'bin/lazygit/lazygit-override.yml', 'bin/lazygit/0.69.0/LICENSE',
    'bin/lazygit/0.69.0/linux-x64/lazygit', 'bin/lazygit/0.69.0/linux-arm64/lazygit',
    'starter/lazy-core.tar.gz', 'starter/nvim/init.lua', 'starter/nvim/lazyvim.json',
    'starter/nvim/lazy-lock.json', 'starter/nvim/lua/plugins/local.lua',
  ]) {
    assert.ok(files.has(required), `missing from package: ${required}`)
  }
  for (const path of files.keys()) {
    assert.ok(!path.startsWith('AGENTS.d/'), 'private knowledge leaked into the package')
    assert.ok(!path.startsWith('node_modules/'), 'node_modules leaked into the package')
    assert.ok(!path.endsWith('/nvim.log'), `stray Neovim log leaked into the package: ${path}`)
  }

  const icon = readFileSync(join(root, 'assets/lazyvim-icon.png'))
  assert.equal(icon.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'assets/lazyvim-icon.png is not a PNG')
  assert.ok(icon.length < 256 * 1024, 'assets/lazyvim-icon.png exceeds the 256 KiB DSH icon limit')
  assert.equal(packageJson.exports?.['./icon'], packageJson.icon, 'the ./icon export must match the package icon')
  const mark = readFileSync(join(root, 'assets/lazyvim-mark.png'))
  assert.equal(mark.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'assets/lazyvim-mark.png is not a PNG')
  for (const screenshot of ['assets/screenshots/co-editing.png', 'assets/screenshots/explaining-code.png', 'assets/screenshots/lazyvim-dashboard.png']) {
    const image = readFileSync(join(root, screenshot))
    assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${screenshot} is not a PNG`)
  }

  for (const [name, entry] of Object.entries(toolsManifest.tools)) {
    for (const [key, expectedMachine] of Object.entries({ 'linux-x64': 62, 'linux-arm64': 183 })) {
      const asset = entry.assets?.[key]
      assert.ok(asset, `missing tool asset ${name}/${key}`)
      const path = `bin/tools/${name}/${entry.version}/${key}/${entry.binary}`
      const packedFile = files.get(path)
      assert.ok(packedFile, `missing bundled tool ${path}`)
      assert.equal(packedFile.mode & 0o111, 0o111, `${path} lost its executable bit`)
      const binary = readFileSync(join(root, path))
      assert.equal(binary.readUInt16LE(18), expectedMachine, `${path} has the wrong ELF machine`)
      assert.equal(createHash('sha256').update(binary).digest('hex'), asset.binarySha256, `${path} checksum differs`)
    }
  }

  for (const [key, expectedMachine] of Object.entries({ 'linux-x64': 62, 'linux-arm64': 183 })) {
    const asset = manifest.assets[key]
    assert.ok(asset, `missing manifest asset ${key}`)
    const binaryPath = `bin/nvim/${manifest.version}/${key}/bin/nvim`
    const packedFile = files.get(binaryPath)
    assert.ok(packedFile, `missing bundled Neovim ${key}`)
    assert.equal(packedFile.mode & 0o111, 0o111, `${key} lost its executable bit`)
    const binary = readFileSync(join(root, binaryPath))
    assert.equal(binary.readUInt16LE(18), expectedMachine, `${key} has the wrong ELF machine`)
    assert.equal(createHash('sha256').update(binary).digest('hex'), asset.binarySha256, `${key} checksum differs`)
  }

  for (const [key, expectedMachine] of Object.entries({ 'linux-x64': 62, 'linux-arm64': 183 })) {
    const asset = lazygitManifest.assets[key]
    assert.ok(asset, `missing lazygit manifest asset ${key}`)
    const binaryPath = `bin/lazygit/${lazygitManifest.version}/${key}/lazygit`
    const packedFile = files.get(binaryPath)
    assert.ok(packedFile, `missing embedded lazygit ${key}`)
    assert.equal(packedFile.mode & 0o111, 0o111, `${binaryPath} lost its executable bit`)
    const binary = readFileSync(join(root, binaryPath))
    assert.equal(binary.readUInt16LE(18), expectedMachine, `${binaryPath} has the wrong ELF machine`)
    assert.equal(createHash('sha256').update(binary).digest('hex'), asset.sha256, `${binaryPath} checksum differs`)
  }

  const client = readFileSync(join(root, 'lib', 'client.js'), 'utf8')
  assert.match(client, /window\.__ModuleLoader__\.load\(\{/u)
  assert.match(client, /id: "dsh-lazyvim"/u)
  assert.match(client, /dsh-lazygit/u)
  assert.match(client, /\/dsh-lazygit\/info/u)
  assert.match(client, /JetBrainsMono Nerd Font/u)
  assert.match(client, /\/dsh-lazyvim\/fonts\/JetBrainsMonoNerdFont-Regular\.ttf/u)
  assert.match(client, /data:image\/png;base64,/u)
  assert.doesNotMatch(client, /\/plugins\/dsh-lazyvim\/assets\/fonts\//u)
  assert.doesNotMatch(client, /require\("@deepseek-ai\//u, 'the Client must not require a DSH package')

  const host = readFileSync(join(root, 'lib', 'index.js'), 'utf8')
  assert.match(host, /export \{[\s\S]*\bapply\b/u)
  assert.match(host, /PACKAGE_ROOT = fileURLToPath\(new URL\("\.\.\/", import\.meta\.url\)\)/u)
  assert.match(host, /\/dsh-lazygit\/info/u)

  let hasLazyManager = false
  let hasLazyVim = false
  await list({
    file: join(root, 'starter', 'lazy-core.tar.gz'),
    onReadEntry(entry) {
      if (entry.path === 'lazy/lazy.nvim/lua/lazy/init.lua') hasLazyManager = true
      if (entry.path === 'lazy/LazyVim/lua/lazyvim/init.lua') hasLazyVim = true
      if (entry.path.includes('/.git/')) throw new Error('unexpected git metadata in the seeded plugin archive')
    },
  })
  assert.equal(hasLazyManager, true, 'lazy.nvim is missing from the LazyVim seed')
  assert.equal(hasLazyVim, true, 'LazyVim is missing from the LazyVim seed')
  assert.ok(existsSync(join(root, 'src', 'host', 'index.js')))

  console.log(`verified ${packed.filename}: ${packed.files.length} files, ${packed.size} bytes packed, ${packed.unpackedSize} bytes unpacked`)
} finally {
  rmSync(cache, { recursive: true, force: true })
}
