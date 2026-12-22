/** Start Neovim inside a normal core terminal tab. */

/**
 * Pick the terminal tab that appeared after the launcher opened it.
 * @param {ReadonlySet<string>} before
 * @param {readonly { id: string, kind: string }[]} tabs
 */
export function findOpenedTerminal(before, tabs) {
  return tabs.find((tab) => tab.kind === 'terminal' && !before.has(tab.id))
}

/**
 * Wait for the freshly opened core terminal, rename it and write the launch
 * command once. The terminal body, holds, reconnect and cleanup stay with the
 * core terminal provider; this helper only uses the shared view.
 *
 * @param {{
 *   sessionId: string,
 *   before: ReadonlySet<string>,
 *   sidebarRight: { tabsIn: (sessionId: string) => readonly any[] },
 *   webTerminals: { view: Function },
 *   title: string,
 *   command: string
 * }} options
 * @returns {Promise<(() => void) | false>}
 */
export async function launchInTerminal({
  sessionId,
  before,
  sidebarRight,
  webTerminals,
  title,
  command,
}) {
  await Promise.resolve()
  const tab = findOpenedTerminal(before, sidebarRight.tabsIn(sessionId))
  if (tab === undefined) return false

  const view = webTerminals.view(sessionId, tab.id, tab.contentId)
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
        view.write(`${command}\r`, false)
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
