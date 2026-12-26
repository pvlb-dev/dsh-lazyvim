/** Shell quoting and the lazygit launch command. */

/** Reserve this exit code for "no lazygit executable was found". */
export const MISSING_BINARY_EXIT = 125

/**
 * Quote a value for a POSIX shell.
 * @param {string} value - raw argument.
 * @returns {string} single-quoted argument.
 */
export function shQuote(value) {
  return `'${String(value).replaceAll("'", "'\\''")}'`
}

/**
 * Build the command sent to the Session's shell after its terminal connects.
 * It runs through a fresh `sh`, so the user's shell may be bash, zsh or fish.
 * The binary path and install hint are positional arguments, never interpolated
 * into shell syntax. The bundled binary is started with the package's override
 * config, which disables lazygit's own updater while preserving the user's
 * config files. The PATH fallback keeps its normal update behavior.
 * @param {string | null | undefined} bundledPath - verified binary path, if any.
 * @param {string | null | undefined} installHint - optional distro install command.
 * @returns {string} the command, without a trailing Enter.
 */
export function buildLaunchCommand(bundledPath, installHint) {
  const path = typeof bundledPath === 'string' ? bundledPath : ''
  const hint = typeof installHint === 'string' ? installHint : ''
  const probe = [
    'if [ -n "$1" ] && [ -x "$1" ]; then exec "$1" --override-config-file "${1%/*}/../../lazygit-override.yml"; fi',
    'if command -v lazygit >/dev/null 2>&1; then exec lazygit; fi',
    'if [ -n "$2" ]; then printf "%s\\n" "$2" >&2; else printf "%s\\n" "lazygit not found" >&2; fi',
    `exit ${MISSING_BINARY_EXIT}`,
  ].join('; ')
  return `exec sh -c ${shQuote(probe)} dsh-lazygit ${shQuote(path)} ${shQuote(hint)}`
}
