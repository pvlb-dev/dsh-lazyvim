/** Minimal msgpack-rpc client for one Session's Neovim socket. */
import { once } from 'node:events'
import { connect } from 'node:net'
import { decodeMultiStream, encode } from '@msgpack/msgpack'

/**
 * @param {string} socketPath
 * @param {{ timeoutMs?: number, signal?: AbortSignal }} [options]
 */
export async function isSocketLive(socketPath, { timeoutMs = 250, signal } = {}) {
  if (typeof socketPath !== 'string' || socketPath.length === 0) return false
  return await new Promise((resolve) => {
    let settled = false
    const socket = connect(socketPath)
    const finish = (value) => {
      if (settled) return
      settled = true
      socket.destroy()
      resolve(value)
    }
    const timer = setTimeout(() => finish(false), timeoutMs)
    const abort = () => finish(false)
    signal?.addEventListener('abort', abort, { once: true })
    socket.once('connect', () => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', abort)
      finish(true)
    })
    socket.once('error', () => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', abort)
      finish(false)
    })
  })
}

function rpcError(value) {
  if (!Array.isArray(value)) return 'Neovim RPC error'
  const [type, message] = value
  return `${String(type ?? 'RPC')}: ${String(message ?? 'request failed')}`
}

/**
 * Send one msgpack-rpc request and wait for its response. The socket is
 * intentionally opened per call; the editor owns the listener and lifetime.
 *
 * @param {string} socketPath
 * @param {string} method
 * @param {unknown[]} params
 * @param {{ timeoutMs?: number, signal?: AbortSignal }} [options]
 */
export async function nvimRequest(socketPath, method, params, { timeoutMs = 4000, signal } = {}) {
  if (signal?.aborted) throw new Error('cancelled')
  const socket = connect(socketPath)
  socket.setNoDelay(true)
  let timer
  let abort
  try {
    await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Neovim RPC timed out')), timeoutMs)
      abort = () => reject(new Error('cancelled'))
      signal?.addEventListener('abort', abort, { once: true })
      socket.once('connect', resolve)
      socket.once('error', reject)
    })
    const id = 1
    socket.write(encode([0, id, method, params]))
    const messages = decodeMultiStream(socket)
    for await (const message of messages) {
      if (!Array.isArray(message) || message[0] !== 1 || message[1] !== id) continue
      if (message[2] !== null && message[2] !== undefined) throw new Error(rpcError(message[2]))
      return message[3]
    }
    throw new Error('Neovim closed the RPC connection without a response')
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    if (abort !== undefined) signal?.removeEventListener('abort', abort)
    socket.destroy()
  }
}

/**
 * Execute fixed Host-owned Lua and parse its JSON result.
 * @param {string} socketPath
 * @param {string} code
 * @param {unknown[]} args
 * @param {{ timeoutMs?: number, signal?: AbortSignal }} [options]
 */
export async function nvimLua(socketPath, code, args = [], options = {}) {
  const value = await nvimRequest(socketPath, 'nvim_exec_lua', [code, args], options)
  if (typeof value !== 'string') throw new Error('Neovim returned a non-JSON tool result')
  try {
    return JSON.parse(value)
  } catch {
    throw new Error('Neovim returned invalid JSON')
  }
}
