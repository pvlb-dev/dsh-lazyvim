/** Per-user paths used by the Host and the launched Neovim process. */
import { createHash } from 'node:crypto'
import { chmodSync, mkdirSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { isAbsolute, join, resolve, sep } from 'node:path'

export const APP_NAME = 'dsh-lazyvim'

/**
 * @param {NodeJS.ProcessEnv} [env]
 * @param {string} [home]
 */
export function resolveXdg(env = process.env, home = homedir()) {
  const pick = (name, fallback) => {
    const value = env[name]
    return typeof value === 'string' && isAbsolute(value) ? value : fallback
  }
  const runtime = env.XDG_RUNTIME_DIR
  return {
    configHome: pick('XDG_CONFIG_HOME', join(home, '.config')),
    dataHome: pick('XDG_DATA_HOME', join(home, '.local', 'share')),
    stateHome: pick('XDG_STATE_HOME', join(home, '.local', 'state')),
    cacheHome: pick('XDG_CACHE_HOME', join(home, '.cache')),
    runtimeBase: typeof runtime === 'string' && isAbsolute(runtime) ? runtime : tmpdir(),
  }
}

/**
 * Paths matching Neovim's NVIM_APPNAME layout. The launch command exports the
 * same XDG homes explicitly so the terminal's nvim and the Host agree.
 */
export function editorPaths(env = process.env, home = homedir()) {
  const xdg = resolveXdg(env, home)
  return {
    ...xdg,
    appName: APP_NAME,
    configDir: join(xdg.configHome, APP_NAME),
    dataDir: join(xdg.dataHome, APP_NAME),
    stateDir: join(xdg.stateHome, APP_NAME),
    cacheDir: join(xdg.cacheHome, APP_NAME),
    lazyDir: join(xdg.dataHome, APP_NAME, 'lazy'),
    runtimeDir: join(xdg.runtimeBase, APP_NAME),
  }
}

/**
 * Socket path for one Session. Session ids are hashed, never used as a path
 * component. The Unix-domain path limit is the reason for the short digest.
 * @param {string} sessionId
 * @param {ReturnType<typeof editorPaths>} paths
 */
export function sessionSocketPath(sessionId, paths) {
  const digest = createHash('sha256').update(sessionId).digest('hex').slice(0, 16)
  return join(paths.runtimeDir, `${digest}.sock`)
}

/** Create a directory that only the current user can traverse. */
export function ensurePrivateDir(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  chmodSync(dir, 0o700)
}

/** Resolve a requested path and test whether it is inside a canonical root. */
export function isInside(root, target) {
  const relative = resolve(target).slice(resolve(root).length)
  return relative === '' || relative.startsWith(sep)
}

export { isAbsolute, join, resolve }
