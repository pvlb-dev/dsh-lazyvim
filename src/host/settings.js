/** LazyVim profile settings, config archive export/import and dotfile repo sync. */
import { execFile } from 'node:child_process'
import { cp, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'
import { create, x as extract } from 'tar'

export const SETTINGS_FILE = 'dsh-lazyvim.json'
export const DEFAULT_SETTINGS = Object.freeze({ welcome: true, dotfilesRepo: '', dotfilesBranch: 'main' })
const run = promisify(execFile)

export function settingsPath(paths) {
  return join(paths.configDir, SETTINGS_FILE)
}

/**
 * Read the profile settings. A missing or malformed file means defaults;
 * never crash the editor because a preference file was damaged.
 */
export async function readSettings(paths) {
  try {
    const raw = JSON.parse(await readFile(settingsPath(paths), 'utf8'))
    return normalizeSettings(raw)
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

function normalizeSettings(raw) {
  const source = raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  return {
    welcome: typeof source.welcome === 'boolean' ? source.welcome : DEFAULT_SETTINGS.welcome,
    dotfilesRepo: typeof source.dotfilesRepo === 'string' ? source.dotfilesRepo : DEFAULT_SETTINGS.dotfilesRepo,
    dotfilesBranch: typeof source.dotfilesBranch === 'string' && source.dotfilesBranch.length > 0 ? source.dotfilesBranch : DEFAULT_SETTINGS.dotfilesBranch,
  }
}

/** Merge known fields and preserve any other keys a user put in the file. */
export async function writeSettings(paths, patch) {
  let raw = {}
  try {
    const parsed = JSON.parse(await readFile(settingsPath(paths), 'utf8'))
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) raw = parsed
  } catch {
    raw = {}
  }
  const merged = { ...raw }
  if (patch.welcome !== undefined) merged.welcome = patch.welcome === true
  if (patch.dotfilesRepo !== undefined) {
    if (typeof patch.dotfilesRepo !== 'string' || patch.dotfilesRepo.length > 2048 || /[\0\r\n]/u.test(patch.dotfilesRepo)) throw new Error('invalid dotfiles repository')
    merged.dotfilesRepo = patch.dotfilesRepo.trim()
  }
  if (patch.dotfilesBranch !== undefined) {
    if (typeof patch.dotfilesBranch !== 'string' || patch.dotfilesBranch.length > 255 || /[\0\r\n ]/u.test(patch.dotfilesBranch)) throw new Error('invalid dotfiles branch')
    merged.dotfilesBranch = patch.dotfilesBranch.trim() || DEFAULT_SETTINGS.dotfilesBranch
  }
  await mkdir(paths.configDir, { recursive: true })
  const file = settingsPath(paths)
  const temp = `${file}.${process.pid}.tmp`
  await writeFile(temp, `${JSON.stringify(merged, null, 2)}\n`, { mode: 0o600 })
  await rename(temp, file)
  return normalizeSettings(merged)
}

function archiveFilter(path) {
  const parts = String(path).split('/')
  return !parts.includes('.git') && !parts.includes('.DS_Store')
}

/** Create a gzip archive of the LazyVim config folder (without .git). */
export async function exportConfig(paths) {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-lazyvim-export-'))
  const file = join(dir, 'dsh-lazyvim-config.tar.gz')
  await create({ gzip: true, cwd: paths.configDir, file, filter: archiveFilter }, ['.'])
  return { file, directory: dir, filename: 'dsh-lazyvim-config.tar.gz' }
}

async function backupConfig(paths) {
  const stamp = new Date().toISOString().replace(/[:.]/gu, '-')
  const dir = join(paths.dataDir, 'backups', `config-${stamp}`)
  await mkdir(dirname(dir), { recursive: true })
  await cp(paths.configDir, dir, { recursive: true, filter: (source) => !source.split('/').includes('.git') })
  return dir
}

async function validateArchive(dir) {
  if (!existsSync(join(dir, 'init.lua')) && !existsSync(join(dir, 'lua'))) throw new Error('archive is not a LazyVim config folder')
  const entries = await readdir(dir, { recursive: true, withFileTypes: true })
  for (const entry of entries) {
    if (entry.isSymbolicLink()) throw new Error('archive contains a symbolic link')
    if (entry.isFile()) {
      const info = await lstat(join(entry.parentPath ?? dir, entry.name))
      if (info.isSymbolicLink()) throw new Error('archive contains a symbolic link')
    }
  }
}

async function replaceConfig(paths, source) {
  const backup = await backupConfig(paths)
  for (const name of await readdir(paths.configDir)) {
    if (name === '.git') continue
    await rm(join(paths.configDir, name), { recursive: true, force: true })
  }
  for (const name of await readdir(source)) {
    if (name === '.git') continue
    await cp(join(source, name), join(paths.configDir, name), { recursive: true })
  }
  return backup
}

/** Validate and apply an uploaded config archive; a backup is always kept. */
export async function importConfig(paths, buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) throw new Error('empty config archive')
  const work = await mkdtemp(join(tmpdir(), 'dsh-lazyvim-import-'))
  const archive = join(work, 'upload.tar.gz')
  const extracted = join(work, 'config')
  try {
    await writeFile(archive, buffer)
    await mkdir(extracted, { recursive: true })
    await extract({ file: archive, cwd: extracted, strict: true, filter: archiveFilter })
    await validateArchive(extracted)
    const backup = await replaceConfig(paths, extracted)
    return { backup, restartRequired: true }
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}

async function git(args, cwd, env) {
  try {
    const result = await run('git', args, {
      cwd,
      env: { ...env, GIT_TERMINAL_PROMPT: '0' },
      timeout: 120_000,
      maxBuffer: 8 * 1024 * 1024,
    })
    return result.stdout
  } catch (error) {
    const detail = error?.stderr?.toString?.().trim() || error?.message || 'git failed'
    const wrapped = new Error(detail)
    wrapped.cause = error
    throw wrapped
  }
}

async function checkoutBranch(dir, branch, env) {
  const refExists = (ref) => git(['rev-parse', '--verify', '--quiet', ref], dir, env).then(() => true, () => false)
  if (await refExists(`refs/remotes/origin/${branch}`)) {
    await git(['checkout', '--quiet', branch], dir, env)
    return
  }
  if (await refExists(`refs/heads/${branch}`)) {
    await git(['checkout', '--quiet', branch], dir, env)
    return
  }
  if (!(await refExists('HEAD'))) {
    await git(['symbolic-ref', 'HEAD', `refs/heads/${branch}`], dir, env)
    return
  }
  await git(['checkout', '--quiet', '-b', branch], dir, env)
}

async function cloneRepo(repo, branch, env) {
  if (!repo) throw new Error('no dotfiles repository configured')
  const parent = await mkdtemp(join(tmpdir(), 'dsh-lazyvim-repo-'))
  const dir = join(parent, 'repo')
  try {
    await git(['clone', '--quiet', repo, dir], parent, env)
    await checkoutBranch(dir, branch, env)
    return { dir, parent }
  } catch (error) {
    await rm(parent, { recursive: true, force: true })
    throw error
  }
}

async function mirror(source, target) {
  for (const name of await readdir(target)) {
    if (name === '.git') continue
    await rm(join(target, name), { recursive: true, force: true })
  }
  for (const name of await readdir(source)) {
    if (name === '.git') continue
    await cp(join(source, name), join(target, name), { recursive: true })
  }
}

/** Mirror the config folder into the configured dotfiles repo and push. */
export async function backupDotfiles(paths, env = process.env) {
  const settings = await readSettings(paths)
  const { dir, parent } = await cloneRepo(settings.dotfilesRepo, settings.dotfilesBranch, env)
  try {
    await mirror(paths.configDir, dir)
    await git(['add', '-A'], dir, env)
    const status = await git(['status', '--porcelain'], dir, env)
    if (status.trim() === '') return { changed: false, branch: settings.dotfilesBranch }
    await git(['commit', '-m', 'Backup LazyVim config'], dir, env)
    await git(['push', '-u', 'origin', settings.dotfilesBranch], dir, env)
    return { changed: true, branch: settings.dotfilesBranch }
  } finally {
    await rm(parent, { recursive: true, force: true })
  }
}

/** Replace the config with the configured dotfiles repo; a backup is kept. */
export async function restoreDotfiles(paths, env = process.env) {
  const settings = await readSettings(paths)
  const { dir, parent } = await cloneRepo(settings.dotfilesRepo, settings.dotfilesBranch, env)
  try {
    if (!existsSync(join(dir, 'init.lua')) && !existsSync(join(dir, 'lua'))) throw new Error('dotfiles repository is not a LazyVim config folder')
    const backup = await replaceConfig(paths, dir)
    return { backup, restartRequired: true }
  } finally {
    await rm(parent, { recursive: true, force: true })
  }
}
