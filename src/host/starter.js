/** Shared LazyVim start reservation for the guide route and agent-driven reveal. */
import { existsSync, lstatSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { installHint, readiness, resolveBundledTools, resolveNvim } from './bundle.js'
import { buildLaunchCommand } from './launch.js'
import { editorPaths, ensurePrivateDir, sessionSocketPath } from './paths.js'
import { isSocketLive } from './rpc.js'
import { seedProfile } from './seed.js'

function validSessionId(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 256 && !/[\0\r\n]/u.test(value)
}

/**
 * @param {{
 *   packageRoot: string,
 *   env?: NodeJS.ProcessEnv,
 *   paths?: ReturnType<typeof editorPaths>,
 *   resolve?: typeof resolveNvim,
 *   seed?: typeof seedProfile,
 *   live?: typeof isSocketLive
 * }} options
 */
export function createStarter(options) {
  const env = options.env ?? process.env
  const paths = options.paths ?? editorPaths(env)
  const packageRoot = options.packageRoot
  const welcomePath = join(packageRoot, 'starter', 'dsh-welcome.lua')
  const resolve = options.resolve ?? ((args) => resolveNvim({ packageRoot, env, ...args }))
  const seed = options.seed ?? seedProfile
  const live = options.live ?? isSocketLive
  const toolsPath = resolveBundledTools({ packageRoot, env, platform: process.platform, arch: process.arch }).dirs.join(':')
  /** @type {Map<string, {at: number, terminalId: string | undefined, body: any}>} */
  const starts = new Map()

  function cancel(sessionId, terminalId) {
    const entry = starts.get(sessionId)
    if (entry === undefined) return
    if (terminalId !== undefined && entry.terminalId !== terminalId) return
    starts.delete(sessionId)
  }

  function pending(sessionId, terminalId) {
    if (!validSessionId(sessionId) || terminalId === undefined) return { status: 400, body: { error: 'invalid-session' } }
    const entry = starts.get(sessionId)
    if (entry === undefined || entry.terminalId !== terminalId) return { status: 200, body: { state: 'idle' } }
    if (entry.body === null) return { status: 200, body: { state: 'starting', sessionId } }
    return { status: 200, body: entry.body }
  }

  async function launch(sessionId, { terminalId } = {}) {
    if (!validSessionId(sessionId)) return { status: 400, body: { error: 'invalid-session' } }
    const socket = sessionSocketPath(sessionId, paths)
    if (await live(socket)) return { status: 200, body: { state: 'live', sessionId, socket } }
    const current = starts.get(sessionId)
    if (current !== undefined) {
      if (terminalId !== undefined && current.terminalId === terminalId) return { status: 200, body: current.body }
      return { status: 200, body: { state: 'starting', sessionId } }
    }

    const record = { at: Date.now(), terminalId, body: null }
    starts.set(sessionId, record)
    setTimeout(() => {
      const entry = starts.get(sessionId)
      if (entry !== undefined && entry.at === record.at) starts.delete(sessionId)
    }, 30_000).unref?.()
    try {
      const nvim = resolve()
      if (!nvim.available) {
        const command = buildLaunchCommand({
          nvimPath: null,
          socketPath: socket,
          env: paths,
          toolsPath,
          welcomePath,
          installHint: installHint() ?? 'Neovim 0.11.2 or newer was not found.',
        })
        record.body = {
          state: 'missing',
          sessionId,
          command,
          nvim,
          checks: readiness({ packageRoot, env, nvim }).checks,
        }
        return { status: 200, body: record.body }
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
        toolsPath,
        welcomePath,
        installHint: installHint() ?? undefined,
      })
      record.body = {
        state: 'ready',
        sessionId,
        socket,
        command,
        nvim,
        seeded,
        checks: readiness({ packageRoot, env, nvim }).checks,
      }
      return { status: 200, body: record.body }
    } catch (error) {
      starts.delete(sessionId)
      throw error
    }
  }

  return { launch, pending, cancel }
}
