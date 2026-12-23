/** Authenticated status and launch routes for the Web client. */
import { createReadStream, existsSync, lstatSync, statSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { installHint, readiness, resolveNvim } from './bundle.js'
import { getRequestRejection } from './fence.js'
import { buildLaunchCommand } from './launch.js'
import { editorPaths, ensurePrivateDir, sessionSocketPath } from './paths.js'
import { isSocketLive } from './rpc.js'
import { seedProfile } from './seed.js'

export const INFO_PATH = '/dsh-lazyvim/info'
export const LAUNCH_PATH = '/dsh-lazyvim/launch'
export const FONT_PATH = '/dsh-lazyvim/fonts/JetBrainsMonoNerdFont-Regular.ttf'
export const FONT_FILE = 'assets/fonts/JetBrainsMonoNerdFont-Regular.ttf'

function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(body))
}

async function readJsonBody(req, limit = 8192) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw new Error('request body is too large')
    chunks.push(chunk)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  if (text.length === 0) return {}
  return JSON.parse(text)
}

function validSessionId(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 256 && !/[\0\r\n]/u.test(value)
}

/**
 * @param {{
 *   packageRoot: string,
 *   env?: NodeJS.ProcessEnv,
 *   home?: string,
 *   paths?: ReturnType<typeof editorPaths>,
 *   resolve?: typeof resolveNvim,
 *   seed?: typeof seedProfile,
 *   live?: typeof isSocketLive
 * }} options
 */
export function createRoutes(options) {
  const env = options.env ?? process.env
  const paths = options.paths ?? editorPaths(env, options.home)
  const packageRoot = options.packageRoot
  const resolve = options.resolve ?? ((args) => resolveNvim({ packageRoot, env, ...args }))
  const seed = options.seed ?? seedProfile
  const live = options.live ?? isSocketLive
  const starts = new Map()

  async function info() {
    const report = readiness({ packageRoot, env, nvim: resolve() })
    return {
      v: 1,
      plugin: 'dsh-lazyvim',
      platform: process.platform,
      arch: process.arch,
      configDir: paths.configDir,
      dataDir: paths.dataDir,
      minNvim: '0.11.2',
      ...report,
      installHint: report.installHint ?? installHint(),
    }
  }

  async function launch(sessionId) {
    if (!validSessionId(sessionId)) return { status: 400, body: { error: 'invalid-session' } }
    const socket = sessionSocketPath(sessionId, paths)
    if (await live(socket)) return { status: 200, body: { state: 'live', sessionId, socket } }
    if (starts.has(sessionId)) return { status: 200, body: { state: 'starting', sessionId } }

    starts.set(sessionId, Date.now())
    try {
      const nvim = resolve()
      if (!nvim.available) {
        const command = buildLaunchCommand({
          nvimPath: null,
          socketPath: socket,
          env: paths,
          installHint: installHint() ?? 'Neovim 0.11.2 or newer was not found.',
        })
        return { status: 200, body: { state: 'missing', sessionId, command, nvim, checks: readiness({ packageRoot, env, nvim }).checks } }
      }

      ensurePrivateDir(paths.runtimeDir)
      if (existsSync(socket)) {
        try {
          const stat = lstatSync(socket)
          if (stat.isSocket() || stat.isFile()) unlinkSync(socket)
        } catch {
          // A racing fresh socket is handled by the next live check.
        }
      }
      const seeded = await seed({ packageRoot, paths, env })
      const command = buildLaunchCommand({
        nvimPath: nvim.path,
        socketPath: socket,
        env: paths,
        installHint: installHint() ?? undefined,
      })
      return {
        status: 200,
        body: {
          state: 'ready',
          sessionId,
          socket,
          command,
          nvim,
          seeded,
          checks: readiness({ packageRoot, env, nvim }).checks,
        },
      }
    } finally {
      setTimeout(() => starts.delete(sessionId), 30_000).unref?.()
    }
  }

  function handler(scope) {
    return async (req, res, peer) => {
      let connection
      try {
        connection = typeof scope.get === 'function' ? scope.get('connection') : undefined
      } catch {
        connection = undefined
      }
      const rejection = getRequestRejection(req, { peer, connection })
      if (rejection !== undefined) {
        sendJson(res, rejection, { error: 'unauthorized' })
        return
      }
      if (req.method === 'GET' && req.url?.split('?')[0] === INFO_PATH) {
        try {
          sendJson(res, 200, await info())
        } catch {
          sendJson(res, 500, { error: 'status-unavailable' })
        }
        return
      }
      if (req.method === 'POST' && req.url?.split('?')[0] === LAUNCH_PATH) {
        let body
        try {
          body = await readJsonBody(req)
        } catch {
          sendJson(res, 400, { error: 'invalid-json' })
          return
        }
        try {
          const result = await launch(body.sessionId)
          sendJson(res, result.status, result.body)
        } catch (error) {
          sendJson(res, 500, { error: 'launch-failed', message: error instanceof Error ? error.message : 'unknown' })
        }
        return
      }
      res.setHeader('allow', 'GET, POST')
      sendJson(res, req.method === 'OPTIONS' ? 204 : 405, req.method === 'OPTIONS' ? {} : { error: 'method-not-allowed' })
    }
  }

  /**
   * Serve the only bundled font. DSH's client-package asset route answers
   * image extensions only, so the web font gets a fixed public route. The
   * path is a constant: no user input names a file.
   */
  function fontHandler(req, res) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('allow', 'GET, HEAD')
      sendJson(res, 405, { error: 'method-not-allowed' })
      return
    }
    const file = join(packageRoot, FONT_FILE)
    let stat
    try {
      stat = statSync(file)
    } catch {
      sendJson(res, 404, { error: 'font-unavailable' })
      return
    }
    res.writeHead(200, {
      'content-type': 'font/ttf',
      'content-length': stat.size,
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    })
    if (req.method === 'HEAD') {
      res.end()
      return
    }
    createReadStream(file).on('error', () => res.destroy()).pipe(res)
  }

  return { paths, info, launch, handler, fontHandler }
}

/**
 * Register the routes when Web is present. The caller keeps the returned
 * disposers in its lifetime.
 * @param {any} scope
 * @param {{ packageRoot: string, env?: NodeJS.ProcessEnv, home?: string }} options
 */
export function registerRoutes(scope, options) {
  const routes = createRoutes(options)
  const handler = routes.handler(scope)
  scope.effect(() => scope.webServer.register({
    kind: 'exact',
    path: INFO_PATH,
    auth: 'required',
    handler,
  }), 'dsh-lazyvim: info route')
  scope.effect(() => scope.webServer.register({
    kind: 'exact',
    path: LAUNCH_PATH,
    auth: 'required',
    handler,
  }), 'dsh-lazyvim: launch route')
  scope.effect(() => scope.webServer.register({
    kind: 'exact',
    path: FONT_PATH,
    handler: routes.fontHandler,
  }), 'dsh-lazyvim: font route')
  return routes
}
