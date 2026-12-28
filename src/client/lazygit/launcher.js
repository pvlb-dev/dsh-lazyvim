/** Start lazygit inside a normal core terminal tab. */

/**
 * Pick the terminal tab that appeared after the launcher clicked "open".
 * The sidebar updates its tab inventory synchronously; the microtask in
 * launchLazygit covers a deferred store commit.
 * @param {ReadonlySet<string>} before - terminal tab ids before opening.
 * @param {readonly { id: string, kind: string }[]} tabs - current sidebar tabs.
 */
export function findOpenedTerminal(before, tabs) {
  return tabs.find(tab => tab.kind === 'terminal' && !before.has(tab.id))
}

/**
 * Wait for the freshly opened core terminal, rename it and inject lazygit once.
 * The core terminal owns xterm, holds, recovery and process cleanup. This
 * helper only writes the launch command into that already-existing terminal.
 *
 * @param {{
 *   sessionId: string,
 *   before: ReadonlySet<string>,
 *   sidebarRight: { tabsIn: (sessionId: string) => readonly any[] },
 *   webTerminals: { view: Function },
 *   title: string,
 *   loadStatus: () => Promise<{ path: string | null, installHint: string | null }>,
 *   buildCommand: (path: string | null, installHint: string | null) => string
 * }} options
 * @returns {Promise<(() => void) | false>}
 */
export async function launchLazygit({
  sessionId,
  before,
  sidebarRight,
  webTerminals,
  title,
  loadStatus,
  buildCommand,
}) {
  // Give a store commit that is deferred past the click one microtask to land.
  await Promise.resolve()
  const tab = findOpenedTerminal(before, sidebarRight.tabsIn(sessionId))
  if (tab === undefined) return false

  const view = webTerminals.view(sessionId, tab.id, tab.contentId)
  const status = await loadStatus()
  let renamed = false
  let sent = false
  let stopped = false
  let unsubscribe = () => {}

  const cleanup = () => {
    if (stopped) return
    stopped = true
    unsubscribe()
    unsubscribe = () => {}
  }

  const check = () => {
    if (stopped) return
    const current = view.state.getSnapshot()
    if (!renamed && current.info !== undefined) {
      renamed = true
      void view.rename(title).catch(() => {})
    }
    if (current.phase === 'closed' || current.issue === 'missingTerminal') {
      cleanup()
      return
    }
    if (sent) return
    if (current.phase === 'connected' && current.writable && current.info?.state === 'running') {
      sent = true
      try {
        view.write(`${buildCommand(status.path, status.path ? null : status.installHint)}\r`, false)
      } catch {
        sent = false
        return
      }
      cleanup()
    }
  }

  unsubscribe = view.state.subscribe(check)
  check()
  return cleanup
}
