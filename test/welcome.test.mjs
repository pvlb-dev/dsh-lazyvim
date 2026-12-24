import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { resolveBundledNvim } from '../src/host/bundle.js'

const PACKAGE_ROOT = new URL('../', import.meta.url).pathname
const WELCOME = join(PACKAGE_ROOT, 'starter', 'dsh-welcome.lua')
const nvim = resolveBundledNvim({ packageRoot: PACKAGE_ROOT, platform: 'linux', arch: 'x64' })

function baseEnv(root) {
  return {
    ...process.env,
    HOME: join(root, 'home'),
    XDG_CONFIG_HOME: join(root, 'config'),
    XDG_DATA_HOME: join(root, 'data'),
    XDG_STATE_HOME: join(root, 'state'),
    XDG_CACHE_HOME: join(root, 'cache'),
    NVIM_APPNAME: 'dsh-lazyvim',
  }
}

function configFile(root) {
  return join(root, 'config', 'dsh-lazyvim', 'dsh-lazyvim.json')
}

function runNvim(root, args, extraEnv = {}) {
  return spawnSync(nvim.path, args, {
    env: { ...baseEnv(root), ...extraEnv },
    encoding: 'utf8',
    timeout: 20_000,
  })
}

function runLua(root, script) {
  const scriptPath = join(root, 'check.lua')
  writeFileSync(scriptPath, script)
  return runNvim(root, ['--headless', '-u', 'NONE', '-i', 'NONE', '-n', '-l', scriptPath], { WELCOME })
}

function parseResult(result) {
  assert.equal(result.status, 0, result.stderr)
  const line = result.stdout.split('\n').find((line) => line.startsWith('RESULT='))
  assert.ok(line, result.stdout)
  return JSON.parse(line.slice('RESULT='.length))
}

const prefs = {
  welcome: true,
  dotfilesRepo: 'https://example.test/dotfiles.git',
  dotfilesBranch: 'main',
  nested: { keep: true },
}

test('the welcome script loads through the launch --cmd injection', {
  skip: nvim.available ? false : nvim.reason,
}, () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-welcome-load-'))
  try {
    const scriptPath = join(root, 'check.lua')
    writeFileSync(scriptPath, [
      'local out = {',
      '  command = vim.fn.exists(":DshLazyVimWelcome"),',
      '  script = vim.fn.exists("#DshLazyVimWelcome#User"),',
      '  uis = #vim.api.nvim_list_uis(),',
      '}',
      'print("RESULT=" .. vim.json.encode(out))',
      '',
    ].join('\n'))
    const loadedRun = runNvim(root, [
      '--headless', '-u', 'NONE', '-i', 'NONE', '-n',
      '--cmd', 'lua local p = vim.env.DSH_LAZYVIM_WELCOME; if p and p ~= "" then pcall(dofile, p) end',
      '-l', scriptPath,
    ], { DSH_LAZYVIM_WELCOME: WELCOME })
    const loaded = parseResult(loadedRun)
    assert.equal(loaded.command, 2, 'DshLazyVimWelcome user command should be defined')
    assert.equal(loaded.script, 1, 'the startup autocmd group should be registered')
    assert.equal(loaded.uis, 0, 'headless Neovim has no UI')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('toggling the welcome persists welcome and preserves other config fields', {
  skip: nvim.available ? false : nvim.reason,
}, () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-welcome-toggle-'))
  try {
    const file = configFile(root)
    mkdirSync(join(root, 'config', 'dsh-lazyvim'), { recursive: true })
    writeFileSync(file, JSON.stringify(prefs, null, 2))
    const check = runLua(root, [
      'local M = dofile(vim.env.WELCOME)',
      'local out = {',
      '  path = M.config_path(),',
      '  before = M.enabled(),',
      '  show_before = M.should_show({ has_ui = true }),',
      '  headless = M.should_show(),',
      '}',
      'out.toggled, out.ok = M.toggle()',
      'out.after = M.enabled()',
      'out.show_after = M.should_show({ has_ui = true })',
      'out.show_headless = M.show()',
      'print("RESULT=" .. vim.json.encode(out))',
      '',
    ].join('\n'))
    const out = parseResult(check)
    assert.equal(out.path, file)
    assert.equal(out.before, true)
    assert.equal(out.show_before, true)
    assert.equal(out.headless, false, 'a headless Neovim must not auto-show')
    assert.equal(out.toggled, false)
    assert.equal(out.ok, true)
    assert.equal(out.after, false)
    assert.equal(out.show_after, false, 'the disabled toggle must suppress the startup float')
    assert.equal(out.show_headless, false, 'show() must be a no-op without a UI')
    assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), { ...prefs, welcome: false })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a missing welcome config defaults to enabled', {
  skip: nvim.available ? false : nvim.reason,
}, () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-welcome-missing-'))
  try {
    const check = runLua(root, [
      'local M = dofile(vim.env.WELCOME)',
      'local out = { enabled = M.enabled(), show = M.should_show({ has_ui = true }) }',
      'out.toggled, out.ok = M.toggle()',
      'print("RESULT=" .. vim.json.encode(out))',
      '',
    ].join('\n'))
    const out = parseResult(check)
    assert.equal(out.enabled, true)
    assert.equal(out.show, true)
    assert.equal(out.toggled, false)
    assert.equal(out.ok, true)
    assert.deepEqual(JSON.parse(readFileSync(configFile(root), 'utf8')), { welcome: false })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a malformed welcome config fails safe and does not crash', {
  skip: nvim.available ? false : nvim.reason,
}, () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-welcome-malformed-'))
  try {
    const file = configFile(root)
    mkdirSync(join(root, 'config', 'dsh-lazyvim'), { recursive: true })
    writeFileSync(file, '{ "welcome": ')
    const check = runLua(root, [
      'local M = dofile(vim.env.WELCOME)',
      'local out = { enabled = M.enabled(), show = M.should_show({ has_ui = true }) }',
      'out.toggled, out.ok = M.toggle()',
      'print("RESULT=" .. vim.json.encode(out))',
      '',
    ].join('\n'))
    const out = parseResult(check)
    assert.equal(out.enabled, true, 'malformed JSON should be treated as enabled')
    assert.equal(out.show, true)
    assert.equal(out.toggled, false)
    assert.equal(out.ok, true)
    assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), { welcome: false })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
