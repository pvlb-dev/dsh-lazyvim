/** Resolve the bundled Neovim and the optional system prerequisites. */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { accessSync, constants, lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MIN_NVIM_VERSION, parseNvimVersion, versionAtLeast } from './launch.js'

export const NVIM_MANIFEST = 'bin/nvim/manifest.json'
export const TOOLS_MANIFEST = 'bin/tools/manifest.json'

function platformKey(platform, arch) {
  if (platform === 'linux' && arch === 'x64') return 'linux-x64'
  if (platform === 'linux' && arch === 'arm64') return 'linux-arm64'
  return undefined
}

function readManifest(packageRoot) {
  const manifest = JSON.parse(readFileSync(join(packageRoot, NVIM_MANIFEST), 'utf8'))
  if (manifest?.schemaVersion !== 1 || manifest.name !== 'nvim') throw new Error('unexpected Neovim manifest')
  if (typeof manifest.version !== 'string' || !/^\d+\.\d+\.\d+$/u.test(manifest.version)) throw new Error('unexpected Neovim version')
  if (manifest.assets === null || typeof manifest.assets !== 'object') throw new Error('Neovim manifest has no assets')
  return manifest
}

/**
 * Verify the extracted bundle. The archive hash in the manifest documents
 * provenance; the executable hash is the value checked at runtime.
 */
export function resolveBundledNvim({ packageRoot, platform = process.platform, arch = process.arch }) {
  let manifest
  try {
    manifest = readManifest(packageRoot)
  } catch (error) {
    return { available: false, platform, arch, version: null, reason: error?.code === 'ENOENT' ? 'manifest-missing' : 'manifest-invalid' }
  }
  const version = manifest.version
  const key = platformKey(platform, arch)
  if (key === undefined) return { available: false, platform, arch, version, reason: 'unsupported-platform' }
  const asset = manifest.assets[key]
  if (asset === undefined || typeof asset.binarySha256 !== 'string' || !/^[0-9a-f]{64}$/iu.test(asset.binarySha256)) {
    return { available: false, platform, arch, version, reason: 'not-bundled' }
  }
  const root = join(packageRoot, 'bin', 'nvim', version, key)
  const binary = join(root, 'bin', 'nvim')
  try {
    const stat = lstatSync(binary)
    if (!stat.isFile() || stat.isSymbolicLink()) return { available: false, platform, arch, version, reason: 'not-a-file' }
    accessSync(binary, constants.X_OK)
    const runtime = join(root, 'share', 'nvim', 'runtime', 'filetype.lua')
    if (lstatSync(runtime).size <= 0) return { available: false, platform, arch, version, reason: 'runtime-missing' }
  } catch {
    return { available: false, platform, arch, version, reason: 'not-executable' }
  }
  let actual
  try {
    actual = createHash('sha256').update(readFileSync(binary)).digest('hex')
  } catch {
    return { available: false, platform, arch, version, reason: 'unreadable' }
  }
  if (actual.toLowerCase() !== asset.binarySha256.toLowerCase()) {
    return { available: false, platform, arch, version, reason: 'checksum-mismatch' }
  }
  return { available: true, platform, arch, version, path: binary, root }
}

/**
 * Verify the pinned helper binaries (fzf, fd, rust-analyzer) for this platform.
 * The whole set is optional for the core editor; missing or mismatched tools
 * are reported rather than silently executed.
 * @param {{ packageRoot: string, platform?: NodeJS.Platform, arch?: string }} options
 */
export function resolveBundledTools({ packageRoot, platform = process.platform, arch = process.arch }) {
  let manifest
  try {
    manifest = JSON.parse(readFileSync(join(packageRoot, TOOLS_MANIFEST), 'utf8'))
  } catch (error) {
    const reason = error?.code === 'ENOENT' ? 'manifest-missing' : 'manifest-invalid'
    return { tools: {}, dirs: [], reason }
  }
  const key = platformKey(platform, arch)
  if (manifest?.schemaVersion !== 1 || manifest.name !== 'tools' || manifest.tools === null || typeof manifest.tools !== 'object') {
    return { tools: {}, dirs: [], reason: 'manifest-invalid' }
  }
  if (key === undefined) return { tools: {}, dirs: [], reason: 'unsupported-platform' }
  const tools = {}
  const dirs = []
  for (const [name, entry] of Object.entries(manifest.tools)) {
    const version = entry?.version
    const binary = entry?.binary
    const asset = entry?.assets?.[key]
    if (typeof version !== 'string' || typeof binary !== 'string' || asset === undefined
      || typeof asset.binarySha256 !== 'string' || !/^[0-9a-f]{64}$/iu.test(asset.binarySha256)) {
      tools[name] = { available: false, reason: 'manifest-invalid' }
      continue
    }
    const root = join(packageRoot, 'bin', 'tools', name, version, key)
    const path = join(root, binary)
    try {
      const stat = lstatSync(path)
      if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('not-a-file')
      accessSync(path, constants.X_OK)
      const actual = createHash('sha256').update(readFileSync(path)).digest('hex')
      if (actual.toLowerCase() !== asset.binarySha256.toLowerCase()) throw new Error('checksum-mismatch')
      tools[name] = { available: true, path, version, root, binary }
      dirs.push(root)
    } catch (error) {
      tools[name] = { available: false, reason: error?.message === 'checksum-mismatch' ? 'checksum-mismatch' : 'not-executable', version }
    }
  }
  return { tools, dirs, reason: dirs.length === 0 ? 'none-available' : undefined }
}

function executableOnPath(name, env) {
  const path = env.PATH
  if (typeof path !== 'string') return null
  for (const dir of path.split(':')) {
    if (dir === '') continue
    const candidate = join(dir, name)
    try {
      accessSync(candidate, constants.X_OK)
      if (lstatSync(candidate).isFile()) return candidate
    } catch {
      // keep looking
    }
  }
  return null
}

function versionOf(path) {
  try {
    const out = spawnSync(path, ['--version'], { encoding: 'utf8', timeout: 10_000 })
    if (out.status !== 0) return null
    return parseNvimVersion(`${out.stdout}\n${out.stderr}`)
  } catch {
    return null
  }
}

/**
 * Prefer the pinned bundled build; fall back to a compatible nvim on PATH.
 * The check is intentionally conservative: a wrong version is reported, not
 * silently used.
 */
export function resolveNvim({ packageRoot, env = process.env, platform = process.platform, arch = process.arch, probe = versionOf } = {}) {
  const bundled = resolveBundledNvim({ packageRoot, platform, arch })
  if (bundled.available) {
    const version = parseNvimVersion(`NVIM v${bundled.version}`)
    return {
      available: true,
      source: 'bundled',
      path: bundled.path,
      version: bundled.version,
      versionObject: version,
      reason: undefined,
    }
  }

  const override = typeof env.DSH_LAZYVIM_NVIM === 'string' && env.DSH_LAZYVIM_NVIM.length > 0
    ? env.DSH_LAZYVIM_NVIM
    : null
  const systemPath = override ?? executableOnPath('nvim', env)
  if (systemPath === null) {
    return {
      available: false,
      source: 'none',
      path: null,
      version: null,
      versionObject: null,
      reason: bundled.reason ?? 'not-found',
      bundledReason: bundled.reason,
    }
  }
  const version = probe(systemPath)
  if (version === null) {
    return { available: false, source: 'system', path: systemPath, version: null, versionObject: null, reason: 'version-unreadable' }
  }
  if (!versionAtLeast(version, MIN_NVIM_VERSION)) {
    return { available: false, source: 'system', path: systemPath, version: version.text, versionObject: version, reason: 'too-old' }
  }
  return { available: true, source: 'system', path: systemPath, version: version.text, versionObject: version }
}

export function checkCommand(name, env = process.env) {
  const path = executableOnPath(name, env)
  return { ok: path !== null, path }
}

export function installHint({ platform = process.platform } = {}) {
  if (platform !== 'linux') return null
  try {
    const release = readFileSync('/etc/os-release', 'utf8')
    if (/^ID_LIKE=.*\b(arch|manjaro)\b/im.test(release) || /^ID=(arch|manjaro)$/im.test(release)) return 'sudo pacman -S neovim'
    if (/^ID_LIKE=.*\b(debian|ubuntu)\b/im.test(release) || /^ID=(debian|ubuntu)$/im.test(release)) return 'sudo apt-get install neovim'
    if (/^ID_LIKE=.*\b(fedora|rhel|centos)\b/im.test(release) || /^ID=(fedora|rhel|centos)$/im.test(release)) return 'sudo dnf install neovim'
  } catch {
    // no distro hint
  }
  return null
}

/**
 * Build the read-only readiness report used by the route and the client.
 */
export function readiness({ packageRoot, env = process.env, platform = process.platform, arch = process.arch, nvim = resolveNvim({ packageRoot, env, platform, arch }) } = {}) {
  const bundledTools = resolveBundledTools({ packageRoot, platform, arch })
  const toolCheck = (id, label, { required = false } = {}) => {
    const bundled = bundledTools.tools[id]
    if (bundled?.available === true) return { id, label, ok: true, required, source: 'bundled', path: bundled.path, detail: `${bundled.version} (bundled)` }
    const system = checkCommand(id, env)
    return { id, label, required, source: system.ok ? 'system' : 'none', ...system }
  }
  const checks = [
    { id: 'nvim', label: 'Neovim', ok: nvim.available, required: true, detail: nvim.available ? `${nvim.version} (${nvim.source})` : (nvim.reason ?? 'not found') },
    { id: 'git', label: 'Git', ...checkCommand('git', env), required: true },
    { id: 'cc', label: 'C compiler (Treesitter)', ...checkCommand('cc', env) },
    { id: 'rg', label: 'ripgrep', ...checkCommand('rg', env) },
    toolCheck('fd', 'fd'),
    toolCheck('fzf', 'fzf'),
    toolCheck('rust-analyzer', 'rust-analyzer'),
    { id: 'rustc', label: 'Rust compiler (system)', ...checkCommand('rustc', env) },
    { id: 'cargo', label: 'Cargo (system)', ...checkCommand('cargo', env) },
    { id: 'curl', label: 'curl', ...checkCommand('curl', env) },
    { id: 'lazygit', label: 'lazygit', ...checkCommand('lazygit', env) },
  ]
  return { nvim, checks, tools: bundledTools.tools, installHint: installHint({ platform }) }
}
