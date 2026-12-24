import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { x as extract } from 'tar'
import { editorPaths } from '../src/host/paths.js'
import {
  backupDotfiles,
  exportConfig,
  importConfig,
  readSettings,
  restoreDotfiles,
  SETTINGS_FILE,
  writeSettings,
} from '../src/host/settings.js'

function tempPaths() {
  const base = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-settings-'))
  const env = {
    XDG_CONFIG_HOME: join(base, 'config'),
    XDG_DATA_HOME: join(base, 'data'),
    XDG_STATE_HOME: join(base, 'state'),
    XDG_CACHE_HOME: join(base, 'cache'),
  }
  const paths = editorPaths(env, join(base, 'home'))
  return { base, paths }
}

test('settings default, round-trip and preserve unrelated keys', async () => {
  const { base, paths } = tempPaths()
  try {
    mkdirSync(paths.configDir, { recursive: true })
    assert.deepEqual(await readSettings(paths), { welcome: true, dotfilesRepo: '', dotfilesBranch: 'main' })
    writeFileSync(join(paths.configDir, SETTINGS_FILE), JSON.stringify({ custom: 'keep', welcome: false }))
    assert.equal((await readSettings(paths)).welcome, false)
    const saved = await writeSettings(paths, { dotfilesRepo: 'git@example.test:me/dotfiles.git', dotfilesBranch: 'trunk' })
    assert.equal(saved.dotfilesRepo, 'git@example.test:me/dotfiles.git')
    const raw = JSON.parse(readFileSync(join(paths.configDir, SETTINGS_FILE), 'utf8'))
    assert.equal(raw.custom, 'keep')
    assert.equal(raw.welcome, false)
    writeFileSync(join(paths.configDir, SETTINGS_FILE), '{broken')
    assert.deepEqual(await readSettings(paths), { welcome: true, dotfilesRepo: '', dotfilesBranch: 'main' })
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test('config archive exports without .git and imports with a backup', async () => {
  const { base, paths } = tempPaths()
  try {
    mkdirSync(join(paths.configDir, 'lua', 'config'), { recursive: true })
    mkdirSync(join(paths.configDir, '.git'), { recursive: true })
    writeFileSync(join(paths.configDir, 'init.lua'), '-- original\n')
    writeFileSync(join(paths.configDir, 'lua', 'config', 'options.lua'), 'return {}\n')
    writeFileSync(join(paths.configDir, SETTINGS_FILE), JSON.stringify({ welcome: false }))
    writeFileSync(join(paths.configDir, '.git', 'HEAD'), 'ref: refs/heads/main\n')
    const archive = await exportConfig(paths)
    try {
      const extracted = join(base, 'extracted')
      mkdirSync(extracted)
      await extract({ file: archive.file, cwd: extracted, strict: true })
      assert.ok(existsSync(join(extracted, 'init.lua')))
      assert.ok(existsSync(join(extracted, 'lua', 'config', 'options.lua')))
      assert.ok(existsSync(join(extracted, SETTINGS_FILE)))
      assert.equal(existsSync(join(extracted, '.git')), false)
      writeFileSync(join(paths.configDir, 'init.lua'), '-- replaced\n')
      const result = await importConfig(paths, readFileSync(archive.file))
      assert.equal(result.restartRequired, true)
      assert.ok(existsSync(result.backup))
      assert.equal(readFileSync(join(paths.configDir, 'init.lua'), 'utf8'), '-- original\n')
      assert.equal(JSON.parse(readFileSync(join(paths.configDir, SETTINGS_FILE), 'utf8')).welcome, false)
      // The user's existing .git is not part of the archive and is preserved.
      assert.equal(existsSync(join(paths.configDir, '.git', 'HEAD')), true)
    } finally {
      rmSync(archive.directory, { recursive: true, force: true })
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test('dotfiles backup and restore mirror the LazyVim config through a bare repo', async () => {
  const { base, paths } = tempPaths()
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: 'DSH Test',
    GIT_AUTHOR_EMAIL: 'dsh@example.test',
    GIT_COMMITTER_NAME: 'DSH Test',
    GIT_COMMITTER_EMAIL: 'dsh@example.test',
  }
  try {
    mkdirSync(paths.configDir, { recursive: true })
    writeFileSync(join(paths.configDir, 'init.lua'), '-- first\n')
    const repo = join(base, 'dotfiles.git')
    execFileSync('git', ['init', '--bare', repo], { env })
    await writeSettings(paths, { dotfilesRepo: repo, dotfilesBranch: 'main' })
    const first = await backupDotfiles(paths, env)
    assert.equal(first.changed, true)
    assert.equal(first.branch, 'main')
    const log = execFileSync('git', ['--git-dir', repo, 'log', '--oneline', 'main'], { env, encoding: 'utf8' })
    assert.match(log, /Backup LazyVim config/u)
    const second = await backupDotfiles(paths, env)
    assert.equal(second.changed, false)
    writeFileSync(join(paths.configDir, 'init.lua'), '-- local edit\n')
    await backupDotfiles(paths, env)
    writeFileSync(join(paths.configDir, 'init.lua'), '-- unbacked local\n')
    const restored = await restoreDotfiles(paths, env)
    assert.equal(restored.restartRequired, true)
    assert.equal(readFileSync(join(paths.configDir, 'init.lua'), 'utf8'), '-- local edit\n')
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})
