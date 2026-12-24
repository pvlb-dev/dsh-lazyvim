/** Build the one-shot POSIX command that opens Neovim in the core terminal. */

export const MISSING_NVIM_EXIT = 125
export const MIN_NVIM_VERSION = '0.11.2'

/** @param {string} value */
export function shQuote(value) {
  return `'${String(value).replaceAll("'", "'\\''")}'`
}

/**
 * The probe is deliberately positional and works under sh, bash, zsh and fish:
 * the core terminal starts the user's shell, not a command directly.
 *
 * @param {{
 *   nvimPath?: string | null,
 *   socketPath: string,
 *   env: { configHome: string, dataHome: string, stateHome: string, cacheHome: string },
 *   installHint?: string,
 *   toolsPath?: string,
 *   welcomePath?: string
 * }} options
 */
export function buildLaunchCommand({ nvimPath, socketPath, env, installHint, toolsPath, welcomePath }) {
  const nvim = typeof nvimPath === 'string' ? nvimPath : ''
  const hint = typeof installHint === 'string' && installHint.length > 0
    ? installHint
    : 'Neovim 0.11.2 or newer was not found; the bundled Linux build is unavailable for this platform.'
  const welcome = typeof welcomePath === 'string' && welcomePath.length > 0 ? welcomePath : ''
  const welcomeCommand = 'lua local p = vim.env.DSH_LAZYVIM_WELCOME; if p and p ~= "" then pcall(dofile, p) end'
  const script = [
    'umask 077',
    'NVIM=$1',
    'SOCKET=$2',
    'HINT=$3',
    'if [ -z "$NVIM" ] || [ ! -x "$NVIM" ]; then',
    '  if command -v nvim >/dev/null 2>&1; then NVIM=$(command -v nvim); else printf "%s\\n" "$HINT" >&2; exit ' + MISSING_NVIM_EXIT + '; fi',
    'fi',
    'rm -f -- "$SOCKET"',
    'export XDG_CONFIG_HOME=$4',
    'export XDG_DATA_HOME=$5',
    'export XDG_STATE_HOME=$6',
    'export XDG_CACHE_HOME=$7',
    'if [ -n "$8" ]; then export PATH="$8:$PATH"; fi',
    'export NVIM_APPNAME=dsh-lazyvim',
    ...(welcome.length > 0 ? ['export DSH_LAZYVIM_WELCOME="$9"'] : []),
    // The core terminal starts in the Session workspace. Passing `.` opens
    // that directory, so LazyVim's file explorer is visible from the start.
    welcome.length > 0
      ? 'exec "$NVIM" --listen "$SOCKET" --cmd ' + shQuote(welcomeCommand) + ' .'
      : 'exec "$NVIM" --listen "$SOCKET" .',
  ].join('\n')
  const args = [
    nvim,
    socketPath,
    hint,
    env.configHome,
    env.dataHome,
    env.stateHome,
    env.cacheHome,
    toolsPath ?? '',
    welcome,
  ].map(shQuote).join(' ')
  return `exec sh -c ${shQuote(script)} dsh-lazyvim ${args}`
}

/** Parse "NVIM v0.13.0" and similar output. */
export function parseNvimVersion(text) {
  const match = /NVIM\s+v?(\d+)\.(\d+)\.(\d+)/u.exec(String(text))
  if (match === null) return null
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), text: `${match[1]}.${match[2]}.${match[3]}` }
}

export function versionAtLeast(version, minimum) {
  if (version === null) return false
  const parts = minimum.split('.').map(Number)
  for (let i = 0; i < 3; i++) {
    const actual = [version.major, version.minor, version.patch][i]
    const needed = parts[i] ?? 0
    if (actual > needed) return true
    if (actual < needed) return false
  }
  return true
}
