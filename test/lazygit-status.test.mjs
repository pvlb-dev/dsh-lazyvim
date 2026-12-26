import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FALLBACK_STATUS,
  STATUS_PATH,
  loadStatus,
  peekStatus,
  resetStatusCache,
  sanitizeStatus,
} from '../src/client/lazygit/status.js'

test('untrusted Host JSON is reduced to the fields the panel uses', () => {
  assert.deepEqual(sanitizeStatus(null), FALLBACK_STATUS)
  assert.deepEqual(sanitizeStatus({ platform: 42, path: '', version: false }), {
    platform: null,
    path: null,
    version: null,
    installHint: null,
  })
  assert.deepEqual(sanitizeStatus({
    platform: 'linux',
    path: '/opt/lazygit',
    version: '0.69.0',
    installHint: 'sudo pacman -S lazygit',
    extra: 'ignored',
  }), {
    platform: 'linux',
    path: '/opt/lazygit',
    version: '0.69.0',
    installHint: 'sudo pacman -S lazygit',
  })
})

test('a successful status request is cached and uses a same-origin GET', async () => {
  resetStatusCache()
  let calls = 0
  const fetchImpl = async (path, init) => {
    calls += 1
    assert.equal(path, STATUS_PATH)
    assert.equal(init.method, 'GET')
    assert.equal(init.credentials, 'same-origin')
    return {
      ok: true,
      json: async () => ({ platform: 'linux', path: '/opt/lazygit', version: '0.69.0', installHint: null }),
    }
  }
  const first = await loadStatus({ fetchImpl, timeoutMs: 100 })
  const second = await loadStatus({ fetchImpl, timeoutMs: 100 })
  assert.equal(calls, 1)
  assert.deepEqual(first, { platform: 'linux', path: '/opt/lazygit', version: '0.69.0', installHint: null })
  assert.equal(second, first)
  assert.equal(peekStatus(), first)
  resetStatusCache()
})

test('a failed lookup resolves to PATH-only fallback and is not cached', async () => {
  resetStatusCache()
  let calls = 0
  const fetchImpl = async () => {
    calls += 1
    return { ok: false, json: async () => ({}) }
  }
  const first = await loadStatus({ fetchImpl, timeoutMs: 100 })
  assert.deepEqual(first, FALLBACK_STATUS)
  assert.equal(peekStatus(), undefined)
  const second = await loadStatus({ fetchImpl, timeoutMs: 100 })
  assert.deepEqual(second, FALLBACK_STATUS)
  assert.equal(calls, 2)
  resetStatusCache()
})

test('a rejected request and malformed JSON both resolve rather than throw', async () => {
  resetStatusCache()
  assert.deepEqual(await loadStatus({ fetchImpl: async () => { throw new Error('offline') } }), FALLBACK_STATUS)
  assert.deepEqual(await loadStatus({
    fetchImpl: async () => ({ ok: true, json: async () => { throw new Error('bad json') } }),
  }), FALLBACK_STATUS)
  resetStatusCache()
})
