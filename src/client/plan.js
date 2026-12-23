/** Fetch the Host's launch plan. */

export const LAUNCH_PATH = '/dsh-lazyvim/launch'

export const FAILED_PLAN = Object.freeze({ state: 'error', message: 'Host unavailable' })

/**
 * @param {unknown} value
 * @returns {typeof FAILED_PLAN | { state: 'ready'|'missing'|'live'|'starting', command?: string, sessionId?: string }}
 */
export function sanitizePlan(value) {
  if (value === null || typeof value !== 'object') return FAILED_PLAN
  const record = value
  const state = record.state
  if (state !== 'ready' && state !== 'missing' && state !== 'live' && state !== 'starting') return FAILED_PLAN
  if (state === 'ready' || state === 'missing') {
    if (typeof record.command !== 'string' || record.command.length === 0) return FAILED_PLAN
    return { state, command: record.command, sessionId: typeof record.sessionId === 'string' ? record.sessionId : undefined }
  }
  return { state }
}

/**
 * @param {string} sessionId
 * @param {{ fetchImpl?: typeof fetch, timeoutMs?: number, terminalId?: string }} [options]
 */
export async function loadLaunchPlan(sessionId, { fetchImpl = globalThis.fetch, timeoutMs = 30_000, terminalId } = {}) {
  if (typeof fetchImpl !== 'function') return { plan: FAILED_PLAN, status: 0 }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(LAUNCH_PATH, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify(terminalId === undefined ? { sessionId } : { sessionId, terminalId }),
      signal: controller.signal,
    })
    if (!response.ok) return { plan: FAILED_PLAN, status: response.status }
    return { plan: sanitizePlan(await response.json()), status: response.status }
  } catch {
    return { plan: FAILED_PLAN, status: 0 }
  } finally {
    clearTimeout(timer)
  }
}
