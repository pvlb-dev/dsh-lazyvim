/** Read the live editor selection for the composer link control. */

export const EDITOR_PATH = '/dsh-lazyvim/editor'
export const SELECTION_PATH = '/dsh-lazyvim/selection'

/**
 * @param {unknown} value
 * @returns {{path: string, relative_path: string, mode: string, start_line: number, end_line: number, text: string, truncated: boolean} | null}
 */
export function sanitizeSelection(value) {
  if (value === null || typeof value !== 'object') return null
  const record = value
  if (record.state !== 'selection') return null
  if (typeof record.text !== 'string' || record.text.trim() === '') return null
  if (typeof record.start_line !== 'number' || typeof record.end_line !== 'number') return null
  const relative = typeof record.relative_path === 'string' ? record.relative_path : ''
  const absolute = typeof record.path === 'string' ? record.path : ''
  if (relative === '' && absolute === '') return null
  return {
    path: absolute,
    relative_path: relative,
    mode: typeof record.mode === 'string' ? record.mode : '',
    start_line: record.start_line,
    end_line: record.end_line,
    text: record.text,
    truncated: record.truncated === true,
  }
}

/**
 * Build the compact composer card shown instead of the quoted text.
 * @param {{relative_path: string, path: string, start_line: number, end_line: number, text: string}} selection
 */
export function selectionSummary(selection) {
  const path = selection.relative_path || selection.path
  const name = path.slice(path.lastIndexOf('/') + 1) || path
  const range = selection.start_line === selection.end_line
    ? `line ${selection.start_line}`
    : `lines ${selection.start_line}-${selection.end_line}`
  return {
    label: `${name} ${range}`,
    title: path,
    detail: `LazyVim · ${range}`,
    body: selection.text,
  }
}

async function post(path, sessionId, { fetchImpl = globalThis.fetch, timeoutMs = 10_000 } = {}) {
  if (typeof fetchImpl !== 'function' || typeof sessionId !== 'string' || sessionId === '') {
    return { ok: false, error: 'request-failed' }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(path, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId }),
      signal: controller.signal,
    })
    const value = await response.json().catch(() => null)
    if (!response.ok) {
      return { ok: false, error: typeof value?.error === 'string' ? value.error : 'request-failed' }
    }
    return { ok: true, value }
  } catch {
    return { ok: false, error: 'request-failed' }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * @param {string} sessionId
 * @param {{fetchImpl?: typeof fetch}} [options]
 * @returns {Promise<boolean>}
 */
export async function loadEditorStatus(sessionId, options) {
  const result = await post(EDITOR_PATH, sessionId, options)
  return result.ok && result.value?.state === 'live'
}

export const EDITOR_STATUS_POLL_MS = 1000

/**
 * Whether the Web terminal roster has a running LazyVim editor terminal.
 * Guide-launched terminals have a random terminal id and are named LazyVim;
 * agent-started editors also use a `lazyvim-` id. This guards the composer
 * control against a socket that outlives a closed terminal tab.
 * @param {readonly any[] | undefined} terminals
 * @returns {boolean}
 */
export function hasLiveEditorTerminal(terminals) {
  if (!Array.isArray(terminals)) return false
  return terminals.some((info) => info?.state === 'running'
    && ((typeof info.id === 'string' && info.id.startsWith('lazyvim-')) || info.title === 'LazyVim'))
}

/**
 * Poll the Session's live editor status while the composer control is mounted.
 * The Host exposes socket liveness, not a change stream, so a request after
 * every interval keeps open and close in sync without a page reload.
 * @param {string} sessionId
 * @param {(live: boolean) => void} onChange
 * @param {{fetchImpl?: typeof fetch, timeoutMs?: number, intervalMs?: number}} [options]
 * @returns {() => void}
 */
export function watchEditorStatus(sessionId, onChange, { intervalMs = EDITOR_STATUS_POLL_MS, ...options } = {}) {
  if (typeof sessionId !== 'string' || sessionId === '' || typeof onChange !== 'function') return () => {}
  let stopped = false
  let timer
  const tick = async () => {
    if (stopped) return
    const live = await loadEditorStatus(sessionId, options).catch(() => false)
    if (stopped) return
    onChange(live)
    if (!stopped) timer = setTimeout(() => { void tick() }, intervalMs)
  }
  void tick()
  return () => {
    stopped = true
    clearTimeout(timer)
  }
}

/**
 * @param {string} sessionId
 * @param {{fetchImpl?: typeof fetch}} [options]
 * @returns {Promise<{ok: true, selection: NonNullable<ReturnType<typeof sanitizeSelection>>} | {ok: false, error: string}>}
 */
export async function loadSelection(sessionId, options) {
  const result = await post(SELECTION_PATH, sessionId, options)
  if (!result.ok) return { ok: false, error: result.error ?? 'selection-unavailable' }
  const selection = sanitizeSelection(result.value)
  return selection === null
    ? { ok: false, error: 'selection-unavailable' }
    : { ok: true, selection }
}
