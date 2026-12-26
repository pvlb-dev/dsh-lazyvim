/** Host half: only binary discovery and its read-only status route. */
import { fileURLToPath } from 'node:url'
import { resolveBundledBinary } from './bundle.js'
import { getRequestRejection } from './fence.js'
import { installHint } from './install-hint.js'

/** Read-only metadata endpoint used by the Client before creating a terminal. */
export const INFO_PATH = '/dsh-lazygit/info'
/** Resolved package root in the built `lib/index.js`; `../` is the package root. */
export const PACKAGE_ROOT = fileURLToPath(new URL('../', import.meta.url))

/**
 * Build a lazily cached status resolver. The hash is checked once per process.
 * @param {{
 *   packageRoot?: string,
 *   platform?: string,
 *   arch?: string,
 *   hint?: string,
 *   resolve?: typeof resolveBundledBinary
 * }} [options]
 * @returns {() => object}
 */
export function createStatusResolver({
  packageRoot = PACKAGE_ROOT,
  platform = process.platform,
  arch = process.arch,
  hint,
  resolve = resolveBundledBinary,
} = {}) {
  let cached
  return () => {
    if (cached !== undefined) return cached
    let binary
    try {
      binary = resolve({ packageRoot, platform, arch })
    } catch {
      binary = { available: false, platform, arch, version: null, reason: 'resolution-failed' }
    }
    cached = {
      v: 1,
      plugin: 'dsh-lazygit',
      platform: binary.platform,
      arch: binary.arch,
      version: binary.version,
      bundled: binary.available,
      ...binary.available ? { path: binary.path } : {},
      ...binary.reason === undefined ? {} : { reason: binary.reason },
      installHint: hint ?? installHint({ platform }),
    }
    return cached
  }
}

/**
 * Send a JSON response with no caching and no cross-origin sharing.
 * @param {import('node:http').ServerResponse} res - response.
 * @param {number} status - HTTP status.
 * @param {unknown} body - JSON payload.
 */
function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(body))
}

/**
 * Register the status route when DSH Web provides a WebServer.
 * @param {any} ctx - Host plugin context.
 * @param {{ status?: () => object, packageRoot?: string }} [options] - test override.
 */
export function apply(ctx, options = {}) {
  const status = options.status ?? createStatusResolver({ packageRoot: options.packageRoot })

  const register = (scope) => {
    const connection = () => {
      try {
        return typeof scope.get === 'function' ? scope.get('connection') : undefined
      } catch {
        return undefined
      }
    }
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: INFO_PATH,
      auth: 'required',
      handler: (req, res, peer) => {
        const rejection = getRequestRejection(req, { peer, connection: connection() })
        if (rejection !== undefined) {
          sendJson(res, rejection, { error: 'unauthorized' })
          return
        }
        if (req.method !== 'GET') {
          res.setHeader('allow', 'GET')
          sendJson(res, 405, { error: 'method-not-allowed' })
          return
        }
        let body
        try {
          body = status()
        } catch {
          sendJson(res, 500, { error: 'status-unavailable' })
          return
        }
        sendJson(res, 200, body)
      },
    }), 'dsh-lazygit: info route')
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['webServer'], register)
  } else if (ctx.webServer !== undefined) {
    register(ctx)
  }
}
