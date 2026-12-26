import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { apply, INFO_PATH, createStatusResolver } from '../src/host/lazygit/index.js'
import { PINNED_VERSION, resolveBundledBinary } from '../src/host/lazygit/bundle.js'
import { getRequestRejection } from '../src/host/lazygit/fence.js'
import { installHint } from '../src/host/lazygit/install-hint.js'

/** Create a tiny valid package layout and return its pieces. */
function packageFixture() {
  const root = mkdtempSync(join(tmpdir(), 'dsh-lazygit-host-'))
  const binary = join(root, 'bin', 'lazygit', PINNED_VERSION, 'linux-x64', 'lazygit')
  mkdirSync(dirname(binary), { recursive: true })
  writeFileSync(binary, '#!/bin/sh\necho fake\n')
  chmodSync(binary, 0o755)
  const sha256 = createHash('sha256').update(readFileSync(binary)).digest('hex')
  writeFileSync(join(root, 'bin', 'lazygit', 'manifest.json'), JSON.stringify({
    schemaVersion: 1,
    name: 'lazygit',
    version: PINNED_VERSION,
    assets: { 'linux-x64': { sha256 } },
  }))
  return { root, binary }
}

test('a verified bundled binary is resolved without running it', (t) => {
  const fixture = packageFixture()
  t.after(() => rmSync(fixture.root, { recursive: true, force: true }))
  const result = resolveBundledBinary({ packageRoot: fixture.root, platform: 'linux', arch: 'x64' })
  assert.equal(result.available, true)
  assert.equal(result.path, fixture.binary)
  assert.equal(result.version, PINNED_VERSION)
})

test('unsupported platforms fall back without inventing a bundle', (t) => {
  const fixture = packageFixture()
  t.after(() => rmSync(fixture.root, { recursive: true, force: true }))
  const result = resolveBundledBinary({ packageRoot: fixture.root, platform: 'darwin', arch: 'arm64' })
  assert.equal(result.available, false)
  assert.equal(result.reason, 'unsupported-platform')
  assert.equal(result.version, PINNED_VERSION)
})

test('a missing executable, a changed file and a symlink are refused', (t) => {
  const fixture = packageFixture()
  t.after(() => rmSync(fixture.root, { recursive: true, force: true }))

  chmodSync(fixture.binary, 0o644)
  assert.equal(resolveBundledBinary({ packageRoot: fixture.root, platform: 'linux', arch: 'x64' }).reason, 'not-executable')
  chmodSync(fixture.binary, 0o755)

  writeFileSync(fixture.binary, 'tampered\n')
  assert.equal(resolveBundledBinary({ packageRoot: fixture.root, platform: 'linux', arch: 'x64' }).reason, 'checksum-mismatch')

  const target = join(fixture.root, 'real-binary')
  writeFileSync(target, '#!/bin/sh\n')
  chmodSync(target, 0o755)
  rmSync(fixture.binary)
  symlinkSync(target, fixture.binary)
  assert.equal(resolveBundledBinary({ packageRoot: fixture.root, platform: 'linux', arch: 'x64' }).reason, 'not-a-file')
})

test('a missing manifest is reported without throwing', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-lazygit-host-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const result = resolveBundledBinary({ packageRoot: root, platform: 'linux', arch: 'x64' })
  assert.equal(result.available, false)
  assert.equal(result.reason, 'manifest-missing')
  assert.equal(result.version, null)
})

test('install hints name the package manager only when the distribution is known', () => {
  assert.equal(installHint({ platform: 'linux', osRelease: 'ID=arch\n' }), 'sudo pacman -S lazygit')
  assert.equal(installHint({ platform: 'linux', osRelease: 'ID=ubuntu\nID_LIKE=debian\n' }), 'sudo apt-get install lazygit')
  assert.equal(installHint({ platform: 'linux', osRelease: 'ID=mystery\n' }), null)
  assert.equal(installHint({ platform: 'darwin' }), null)
})

test('the status route is guarded for both DSH auth shapes', () => {
  const headers = { host: 'localhost:3080' }
  assert.equal(getRequestRejection({ headers }), undefined)
  assert.equal(getRequestRejection({ headers: { host: 'evil.example' } }), 403)
  assert.equal(getRequestRejection({ headers: { ...headers, 'sec-fetch-site': 'cross-site' } }), 403)
  assert.equal(getRequestRejection({ headers, socket: { remoteAddress: '127.0.0.1' } }), undefined)
  assert.equal(getRequestRejection({ headers, socket: { remoteAddress: '10.0.0.8' } }), 403)
  assert.equal(getRequestRejection({ headers }, { peer: {} }), undefined)
  assert.equal(getRequestRejection({ headers }, {
    connection: { requestRejection: () => undefined },
  }), undefined)
  assert.equal(getRequestRejection({ headers }, {
    connection: { requestRejection: () => 401 },
  }), 401)
  assert.equal(getRequestRejection({ headers }, {
    connection: { admit: () => ({ peer: { id: 1 } }) },
  }), undefined)
  assert.equal(getRequestRejection({ headers }, {
    connection: { admit: () => ({ rejection: 403 }) },
  }), 403)
})

test('the Host route exposes only GET and keeps its auth fence', () => {
  let registration
  const status = () => ({ plugin: 'dsh-lazygit', bundled: false, installHint: null })
  const ctx = {
    inject(_names, callback) {
      callback({
        effect(fn) { return fn() },
        webServer: {
          register(route) {
            registration = route
            return () => {}
          },
        },
        get() { return undefined },
      })
    },
  }
  apply(ctx, { status })
  assert.equal(registration.path, INFO_PATH)
  assert.equal(registration.auth, 'required')

  const request = (method, headers = { host: 'localhost:3080' }, peer) => {
    const res = {
      headers: {},
      statusCode: 0,
      body: undefined,
      setHeader(key, value) { this.headers[key.toLowerCase()] = value },
      end(body) { this.body = body },
    }
    registration.handler({ method, headers }, res, peer)
    return res
  }

  assert.equal(request('GET').statusCode, 200)
  assert.equal(JSON.parse(request('GET').body).plugin, 'dsh-lazygit')
  assert.equal(request('POST').statusCode, 405)
  assert.equal(request('GET', { host: 'evil.example' }, undefined).statusCode, 403)
})

test('the status resolver hashes once and carries the install hint', () => {
  let calls = 0
  const status = createStatusResolver({
    platform: 'linux',
    arch: 'x64',
    hint: 'sudo pacman -S lazygit',
    resolve: () => {
      calls += 1
      return { available: false, platform: 'linux', arch: 'x64', version: PINNED_VERSION, reason: 'checksum-mismatch' }
    },
  })
  const first = status()
  const second = status()
  assert.equal(calls, 1)
  assert.equal(first, second)
  assert.equal(first.bundled, false)
  assert.equal(first.reason, 'checksum-mismatch')
  assert.equal(first.installHint, 'sudo pacman -S lazygit')
  assert.equal('path' in first, false)
})
