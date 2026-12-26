/**
 * Whether a Host string is a loopback name or address.
 * @param {string | undefined} value
 * @returns {boolean}
 */
function isLoopbackHostname(value) {
  if (value === undefined) return false
  let hostname = value.trim().toLowerCase()
  if (hostname.startsWith('[')) {
    const end = hostname.indexOf(']')
    if (end < 0) return false
    hostname = hostname.slice(1, end)
  } else {
    hostname = hostname.split(':')[0]
  }
  return hostname === 'localhost' || hostname === '::1' || hostname === '0:0:0:0:0:0:0:1' || hostname.startsWith('127.')
}

/**
 * Whether a socket address belongs to the loopback interface.
 * @param {string | undefined} value
 * @returns {boolean}
 */
function isLoopbackAddress(value) {
  if (value === undefined) return false
  const clean = value.replace(/^::ffff:/u, '').toLowerCase()
  return clean === '::1' || clean === '0:0:0:0:0:0:0:1' || clean.startsWith('127.')
}

/**
 * Normalize Connection rejection shapes to a status code.
 * @param {unknown} rejection
 * @returns {number | undefined}
 */
function rejectionStatus(rejection) {
  if (rejection === undefined) return undefined
  return rejection === 401 ? 401 : 403
}

/**
 * Guard the read-only plugin route.
 *
 * DSH 0.3's WebServer admits the route and passes the admitted Peer; an
 * admitted Peer is sufficient. DSH 0.2 needs the Connection request gate. If
 * no Connection service exists (tests, bare runners), only loopback callers
 * are accepted.
 *
 * @param {import('node:http').IncomingMessage} req
 * @param {{ peer?: unknown, connection?: { requestRejection?: Function, admit?: Function } }} [options]
 * @returns {number | undefined} 401/403 when rejected, otherwise undefined.
 */
export function getRequestRejection(req, { peer, connection } = {}) {
  if (peer !== undefined) return undefined

  if (connection !== undefined && typeof connection.requestRejection === 'function') {
    try {
      return rejectionStatus(connection.requestRejection(req))
    } catch {
      return 403
    }
  }
  if (connection !== undefined && typeof connection.admit === 'function') {
    try {
      const admission = connection.admit(req)
      if (admission !== null && typeof admission === 'object' && 'peer' in admission) return undefined
      return rejectionStatus(admission?.rejection) ?? 403
    } catch {
      return 403
    }
  }

  const headers = req?.headers ?? {}
  if (headers['sec-fetch-site'] === 'cross-site') return 403
  if (!isLoopbackHostname(headers.host)) return 403

  for (const value of [headers.origin, headers.referer]) {
    if (value === undefined) continue
    try {
      if (!isLoopbackHostname(new URL(value).hostname)) return 403
    } catch {
      return 403
    }
  }

  if (req?.socket !== undefined && !isLoopbackAddress(req.socket.remoteAddress)) return 403
  return undefined
}
