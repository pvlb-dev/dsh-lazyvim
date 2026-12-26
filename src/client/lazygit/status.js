/** Lazy, same-origin lookup of the Host's binary status. */

/** The route registered by the Host half. */
export const STATUS_PATH = '/dsh-lazygit/info'

/** What the Client uses when the Host route is unavailable. */
export const FALLBACK_STATUS = Object.freeze({
  platform: null,
  path: null,
  version: null,
  installHint: null,
})

let cached
let inFlight

/**
 * Convert an untrusted JSON response into the small shape the panel needs.
 * @param {unknown} value
 * @returns {typeof FALLBACK_STATUS}
 */
export function sanitizeStatus(value) {
  if (value === null || typeof value !== 'object') return FALLBACK_STATUS
  const record = value
  return {
    platform: typeof record.platform === 'string' ? record.platform : null,
    path: typeof record.path === 'string' && record.path.length > 0 ? record.path : null,
    version: typeof record.version === 'string' ? record.version : null,
    installHint: typeof record.installHint === 'string' && record.installHint.length > 0
      ? record.installHint
      : null,
  }
}

/**
 * Cached status, if a previous request succeeded.
 * @returns {typeof FALLBACK_STATUS | undefined}
 */
export function peekStatus() {
  return cached
}

/**
 * Load the Host status. Failures resolve to a PATH-only fallback and are not
 * cached, so a later panel can retry after the Host route becomes reachable.
 * @param {{ fetchImpl?: typeof fetch, timeoutMs?: number }} [options]
 * @returns {Promise<typeof FALLBACK_STATUS>}
 */
export function loadStatus({ fetchImpl = globalThis.fetch, timeoutMs = 4000 } = {}) {
  if (cached !== undefined) return Promise.resolve(cached)
  if (inFlight !== undefined) return inFlight
  inFlight = (async () => {
    if (typeof fetchImpl !== 'function') return FALLBACK_STATUS
    const controller = new AbortController()
    const timer = setTimeout(() => { controller.abort() }, timeoutMs)
    try {
      const response = await fetchImpl(STATUS_PATH, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { accept: 'application/json' },
        signal: controller.signal,
      })
      if (!response.ok) return FALLBACK_STATUS
      const value = sanitizeStatus(await response.json())
      cached = value
      return value
    } catch {
      return FALLBACK_STATUS
    } finally {
      clearTimeout(timer)
    }
  })().finally(() => { inFlight = undefined })
  return inFlight
}

/** Test-only cache reset. */
export function resetStatusCache() {
  cached = undefined
  inFlight = undefined
}
