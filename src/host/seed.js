/** Seed the isolated LazyVim profile and its pinned plugin set. */
import { cpSync, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { x as extract } from 'tar'

function hasInit(configDir) {
  return existsSync(join(configDir, 'init.lua'))
}

function hasLazyManager(lazyDir) {
  return existsSync(join(lazyDir, 'lazy.nvim'))
}

async function seedConfig({ packageRoot, paths }) {
  if (hasInit(paths.configDir)) return false
  const starter = join(packageRoot, 'starter', 'nvim')
  if (!existsSync(join(starter, 'init.lua'))) throw new Error('LazyVim starter is missing from the package')
  mkdirSync(paths.configDir, { recursive: true })
  cpSync(starter, paths.configDir, { recursive: true, force: false, errorOnExist: false })
  return true
}

async function seedLazy({ packageRoot, paths }) {
  if (hasLazyManager(paths.lazyDir)) return false
  if (existsSync(paths.lazyDir)) throw new Error('LazyVim data directory exists but has no lazy.nvim; refusing to overwrite it')
  const archive = join(packageRoot, 'starter', 'lazy-core.tar.gz')
  if (!existsSync(archive)) throw new Error('LazyVim plugin archive is missing from the package')
  mkdirSync(paths.dataDir, { recursive: true })
  const temp = join(paths.dataDir, '.dsh-lazyvim-seed')
  rmSync(temp, { recursive: true, force: true })
  mkdirSync(temp, { recursive: true })
  try {
    await extract({ file: archive, cwd: temp, strict: true })
    const seeded = join(temp, 'lazy')
    if (!existsSync(join(seeded, 'lazy.nvim'))) throw new Error('LazyVim plugin archive did not contain lazy.nvim')
    renameSync(seeded, paths.lazyDir)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
  return true
}

/**
 * Seed only when a piece is absent. Existing user config and data are never
 * replaced; `~/.config/nvim` is not involved at all.
 */
export async function seedProfile({ packageRoot, paths }) {
  const configSeeded = await seedConfig({ packageRoot, paths })
  const lazySeeded = await seedLazy({ packageRoot, paths })
  return { configDir: paths.configDir, dataDir: paths.dataDir, lazyDir: paths.lazyDir, configSeeded, lazySeeded }
}
