import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { c as create } from 'tar'
import { seedProfile } from '../src/host/seed.js'
import { editorPaths } from '../src/host/paths.js'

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
