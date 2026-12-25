import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { c as create } from 'tar'
import { seedProfile } from '../src/host/seed.js'
import { editorPaths } from '../src/host/paths.js'
import { resolveBundledNvim } from '../src/host/bundle.js'

const PACKAGE_ROOT = new URL('../', import.meta.url).pathname
const bundled = resolveBundledNvim({ packageRoot: PACKAGE_ROOT, platform: 'linux', arch: 'x64' })

test('seedProfile copies config once and extracts the lazy archive', async () => {
  const base = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-seed-'))
  const packageRoot = join(base, 'package')
  const source = join(base, 'archive-source')
  const env = {
    XDG_CONFIG_HOME: join(base, 'config-home'),
    XDG_DATA_HOME: join(base, 'data-home'),
    XDG_STATE_HOME: join(base, 'state-home'),
    XDG_CACHE_HOME: join(base, 'cache-home'),
  }
  const paths = editorPaths(env, join(base, 'home'))
  try {
    mkdirSync(join(packageRoot, 'starter', 'nvim'), { recursive: true })
    writeFileSync(join(packageRoot, 'starter', 'nvim', 'init.lua'), 'sentinel -- starter\n')
    writeFileSync(join(packageRoot, 'starter', 'nvim', 'lazyvim.json'), '{"extras":[]}\n')
    mkdirSync(join(source, 'lazy', 'lazy.nvim'), { recursive: true })
    writeFileSync(join(source, 'lazy', 'lazy.nvim', 'init.lua'), 'return {}\n')
    await create({ gzip: true, cwd: source, file: join(packageRoot, 'starter', 'lazy-core.tar.gz') }, ['lazy'])

    const first = await seedProfile({ packageRoot, paths })
    assert.equal(first.configSeeded, true)
    assert.equal(first.lazySeeded, true)
    assert.equal(readFileSync(join(paths.configDir, 'init.lua'), 'utf8'), 'sentinel -- starter\n')
    assert.ok(existsSync(join(paths.lazyDir, 'lazy.nvim', 'init.lua')))

    writeFileSync(join(paths.configDir, 'init.lua'), 'user edit\n')
    const second = await seedProfile({ packageRoot, paths })
    assert.equal(second.configSeeded, false)
    assert.equal(second.lazySeeded, false)
    assert.equal(readFileSync(join(paths.configDir, 'init.lua'), 'utf8'), 'user edit\n')
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test('the real package seeds a LazyVim profile that starts without fetching plugins', { skip: bundled.available ? false : bundled.reason }, async () => {
  const base = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-real-seed-'))
  const env = {
    ...process.env,
    HOME: join(base, 'home'),
    XDG_CONFIG_HOME: join(base, 'config'),
    XDG_DATA_HOME: join(base, 'data'),
    XDG_STATE_HOME: join(base, 'state'),
    XDG_CACHE_HOME: join(base, 'cache'),
  }
  const paths = editorPaths(env, env.HOME)
  try {
    const seeded = await seedProfile({ packageRoot: PACKAGE_ROOT, paths })
    assert.equal(seeded.configSeeded, true)
    assert.equal(seeded.lazySeeded, true)
    const result = spawnSync(bundled.path, [
      '--headless',
      '-c', "lua local s=require('lazy').stats(); print('LAZY_OK', s.count)",
      '-c', "lua print('ROCKS', require('lazy.core.config').options.rocks.enabled)",
      '-c', "lua vim.cmd('set filetype=python'); print('OPTIONS', vim.o.wrap, vim.o.showbreak == '+++ ', vim.o.mouse, vim.o.expandtab, vim.bo.shiftwidth, vim.bo.tabstop, vim.bo.softtabstop, vim.bo.expandtab, vim.g.python_recommended_style)",
      '-c', 'qa!',
    ], {
      env: { ...env, NVIM_APPNAME: 'dsh-lazyvim' },
      encoding: 'utf8',
      timeout: 60_000,
    })
    assert.equal(result.status, 0, result.stderr)
    const output = `${result.stdout}\n${result.stderr}`
    assert.match(output, /LAZY_OK 44/u)
    assert.match(output, /ROCKS false/u)
    assert.match(output, /OPTIONS true true a true 2 2 2 true 0/u)
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

test('seedProfile refuses to overwrite an unseeded lazy data directory', async () => {
  const base = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-seed-bad-'))
  const packageRoot = join(base, 'package')
  const env = { XDG_CONFIG_HOME: join(base, 'c'), XDG_DATA_HOME: join(base, 'd'), XDG_STATE_HOME: join(base, 's'), XDG_CACHE_HOME: join(base, 'k') }
  const paths = editorPaths(env, join(base, 'h'))
  try {
    mkdirSync(join(packageRoot, 'starter', 'nvim'), { recursive: true })
    writeFileSync(join(packageRoot, 'starter', 'nvim', 'init.lua'), 'init\n')
    mkdirSync(paths.lazyDir, { recursive: true })
    writeFileSync(join(paths.lazyDir, 'keep.txt'), 'keep')
    await assert.rejects(() => seedProfile({ packageRoot, paths }), /refusing to overwrite/u)
    assert.equal(readFileSync(join(paths.lazyDir, 'keep.txt'), 'utf8'), 'keep')
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})
