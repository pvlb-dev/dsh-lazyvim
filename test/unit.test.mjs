import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { Writable } from 'node:stream'
import test from 'node:test'
import { parseNvimVersion, buildLaunchCommand, versionAtLeast } from '../src/host/launch.js'
import { readiness, resolveBundledNvim, resolveBundledTools } from '../src/host/bundle.js'
import { editorPaths, sessionSocketPath } from '../src/host/paths.js'
import { NO_EDITOR, resolveWorkspacePath } from '../src/host/tools.js'
import { createRoutes, FONT_FILE, FONT_PATH } from '../src/host/routes.js'
import { hasLiveEditorTerminal, loadEditorStatus, loadSelection, selectionSummary, watchEditorStatus } from '../src/client/selection.js'
import { createStarter } from '../src/host/starter.js'
import { findOpenedTerminal } from '../src/client/launcher.js'
import { loadLaunchPlan, sanitizePlan } from '../src/client/plan.js'
import { resolveBundledBinary } from '../src/host/lazygit/bundle.js'

const PACKAGE_ROOT = new URL('../', import.meta.url).pathname

test('dsh-lazygit is not an installation dependency; its Lazygit half is embedded', () => {
  const manifest = JSON.parse(readFileSync(join(PACKAGE_ROOT, 'package.json'), 'utf8'))
  assert.equal(manifest.peerDependencies?.['dsh-lazygit'], undefined)
  assert.equal(manifest.peerDependenciesMeta?.['dsh-lazygit'], undefined)
  assert.equal(manifest.dependencies?.['dsh-lazygit'], undefined)
  const patch = readFileSync(join(PACKAGE_ROOT, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, /- id: dsh-lazyvim\n\s+name: dsh-lazyvim/u)
  assert.doesNotMatch(patch, /- id: dsh-lazygit\n/u)
})

test('the embedded lazygit 0.69.0 binaries verify for Linux x64 and arm64', () => {
  for (const [platform, arch] of [['linux', 'x64'], ['linux', 'arm64']]) {
    const binary = resolveBundledBinary({ packageRoot: PACKAGE_ROOT, platform, arch })
    assert.equal(binary.available, true, `${platform}/${arch}: ${binary.reason}`)
    assert.equal(binary.version, '0.69.0')
  }
})

test('parseNvimVersion accepts real Neovim output', () => {
  assert.deepEqual(parseNvimVersion('NVIM v0.13.0\nBuild type: Release'), {
    major: 0,
    minor: 13,
    patch: 0,
    text: '0.13.0',
  })
  assert.equal(parseNvimVersion('no version'), null)
})

test('versionAtLeast compares all three components', () => {
  assert.equal(versionAtLeast(parseNvimVersion('NVIM v0.11.2'), '0.11.2'), true)
  assert.equal(versionAtLeast(parseNvimVersion('NVIM v0.11.1'), '0.11.2'), false)
  assert.equal(versionAtLeast(parseNvimVersion('NVIM v0.13.0'), '0.11.2'), true)
})

test('the editor selection route serializes the live visual range', async () => {
  const routes = createRoutes({
    packageRoot: PACKAGE_ROOT,
    workspaceFor: async () => '/workspace',
    readEditor: async () => ({
      path: '/workspace/src/example.ts',
      relative_path: 'src/example.ts',
      selection: { mode: 'V', start_line: 2, end_line: 3, text: 'two\nthree', truncated: false },
    }),
  })
  const result = await routes.selection('session-1')
  assert.equal(result.status, 200)
  assert.deepEqual(result.body, {
    state: 'selection',
    path: '/workspace/src/example.ts',
    relative_path: 'src/example.ts',
    mode: 'V',
    start_line: 2,
    end_line: 3,
    text: 'two\nthree',
    truncated: false,
  })
})

test('the editor selection route distinguishes unavailable, empty and no-file states', async () => {
  const base = { packageRoot: PACKAGE_ROOT, workspaceFor: async () => '/workspace' }
  assert.equal((await createRoutes(base).selection('session-1')).body.error, 'editor-unavailable')
  const empty = createRoutes({ ...base, readEditor: async () => ({ path: '/w/a', relative_path: 'a', selection: null }) })
  assert.equal((await empty.selection('session-1')).body.error, 'no-selection')
  const missing = createRoutes({
    ...base,
    readEditor: async () => { throw new Error(NO_EDITOR) },
  })
  assert.equal((await missing.selection('session-1')).body.error, 'editor-unavailable')
})

test('the editor status route reports the Session socket state', async () => {
  const routes = createRoutes({
    packageRoot: PACKAGE_ROOT,
    live: async () => true,
  })
  assert.deepEqual((await routes.editorStatus('session-1')).body, { state: 'live' })
})

test('the composer selection helper posts the Session and sanitizes the reply', async () => {
  const calls = []
  const fetchImpl = async (path, init) => {
    calls.push({ path, init })
    return new Response(JSON.stringify({
      state: 'selection',
      path: '/workspace/src/a.ts',
      relative_path: 'src/a.ts',
      mode: 'v',
      start_line: 1,
      end_line: 1,
      text: 'one',
      truncated: false,
    }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  const result = await loadSelection('session-1', { fetchImpl })
  assert.equal(result.ok, true)
  assert.equal(calls[0].path, '/dsh-lazyvim/selection')
  assert.equal(JSON.parse(calls[0].init.body).sessionId, 'session-1')
  assert.deepEqual(selectionSummary(result.selection), {
    label: 'a.ts line 1',
    title: 'src/a.ts',
    detail: 'LazyVim · line 1',
    body: 'one',
  })
  assert.equal(await loadEditorStatus('session-1', { fetchImpl: async () => new Response(JSON.stringify({ state: 'live' }), { status: 200 }) }), true)
})

test('the composer presence polling follows the editor opening and closing', async () => {
  let state = 'idle'
  const seen = []
  const stop = watchEditorStatus('session-1', (live) => { seen.push(live) }, {
    intervalMs: 5,
    fetchImpl: async () => new Response(JSON.stringify({ state }), { status: 200 }),
  })
  const waitFor = async (predicate) => {
    const deadline = Date.now() + 2000
    while (!predicate()) {
      if (Date.now() > deadline) throw new Error('timed out waiting for editor status')
      await new Promise((resolve) => setTimeout(resolve, 2))
    }
  }
  try {
    await waitFor(() => seen.at(-1) === false)
    state = 'live'
    await waitFor(() => seen.at(-1) === true)
    state = 'idle'
    await waitFor(() => seen.at(-1) === false)
    const count = seen.length
    stop()
    await new Promise((resolve) => setTimeout(resolve, 25))
    assert.equal(seen.length, count)
  } finally {
    stop()
  }
})

test('the composer attach guard recognizes LazyVim terminals', () => {
  assert.equal(hasLiveEditorTerminal(undefined), false)
  assert.equal(hasLiveEditorTerminal([]), false)
  assert.equal(hasLiveEditorTerminal([{ id: 'lazyvim-1', title: 'LazyVim', state: 'exited' }]), false)
  assert.equal(hasLiveEditorTerminal([{ id: 'lazyvim-1', title: 'LazyVim', state: 'running' }]), true)
  assert.equal(hasLiveEditorTerminal([{ id: 'random-id', title: 'LazyVim', state: 'running' }]), true)
  assert.equal(hasLiveEditorTerminal([{ id: 'random-id', title: 'Terminal', state: 'running' }]), false)
})

test('the font route serves the bundled regular face', async () => {
  const routes = createRoutes({ packageRoot: PACKAGE_ROOT })
  const chunks = []
  const res = new Writable({
    write(chunk, _encoding, callback) {
      chunks.push(chunk)
      callback()
    },
  })
  res.writeHead = (status, headers) => {
    res.statusCode = status
    res.headers = headers
    return res
  }
  const finished = new Promise((resolve, reject) => {
    res.once('finish', resolve)
    res.once('error', reject)
  })
  routes.fontHandler({ method: 'GET' }, res)
  await finished
  assert.equal(res.statusCode, 200)
  assert.equal(res.headers['content-type'], 'font/ttf')
  assert.equal(FONT_PATH, '/dsh-lazyvim/fonts/JetBrainsMonoNerdFont-Regular.ttf')
  assert.deepEqual(Buffer.concat(chunks), readFileSync(join(PACKAGE_ROOT, FONT_FILE)))
})

test('bundled Neovim manifest verifies the extracted x64 build', () => {
  const result = resolveBundledNvim({ packageRoot: PACKAGE_ROOT, platform: 'linux', arch: 'x64' })
  assert.equal(result.available, true, result.reason)
  assert.equal(result.version, '0.13.0')
  assert.match(result.path, /bin\/nvim\/0\.13\.0\/linux-x64\/bin\/nvim$/u)
})

test('socket paths are short, stable and session-specific', () => {
  const paths = editorPaths({}, '/home/test')
  const a = sessionSocketPath('session-a', paths)
  const b = sessionSocketPath('session-a', paths)
  const c = sessionSocketPath('session-b', paths)
  assert.equal(a, b)
  assert.notEqual(a, c)
  assert.ok(a.length < 100)
  assert.match(a, /[0-9a-f]{16}\.sock$/u)
})

test('workspace paths reject a symlink escape', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-work-'))
  const outside = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-out-'))
  try {
    writeFileSync(join(root, 'inside.txt'), 'ok')
    writeFileSync(join(outside, 'outside.txt'), 'no')
    symlinkSync(join(outside, 'outside.txt'), join(root, 'escape.txt'))
    assert.equal(resolveWorkspacePath(root, 'inside.txt').path, join(root, 'inside.txt'))
    assert.throws(() => resolveWorkspacePath(root, 'escape.txt'), /outside this Session workspace/u)
    assert.throws(() => resolveWorkspacePath(root, join(outside, 'outside.txt')), /outside this Session workspace/u)
    const trusted = resolveWorkspacePath(root, join(outside, 'outside.txt'), { trustedRoots: [outside] })
    assert.equal(trusted.root, outside)
    assert.equal(trusted.path, join(outside, 'outside.txt'))
  } finally {
    rmSync(root, { recursive: true, force: true })
    rmSync(outside, { recursive: true, force: true })
  }
})

test('launch command quotes paths and passes the socket once', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-lazyvim launch '))
  try {
    const fake = join(root, 'fake nvim')
    writeFileSync(fake, '#!/bin/sh\nprintf "%s\\n" "$@"\n')
    chmodSync(fake, 0o755)
    const socket = join(root, 'a socket.sock')
    const command = buildLaunchCommand({
      nvimPath: fake,
      socketPath: socket,
      env: { configHome: join(root, 'config'), dataHome: join(root, 'data'), stateHome: join(root, 'state'), cacheHome: join(root, 'cache') },
    })
    const result = spawnSync('/bin/sh', ['-c', command], { encoding: 'utf8', timeout: 10_000 })
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /--listen\n.*a socket\.sock\n\./isu)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('client plan validation rejects malformed Host replies', () => {
  assert.deepEqual(sanitizePlan({ state: 'ready', command: 'nc' }), { state: 'ready', command: 'nc', sessionId: undefined })
  assert.equal(sanitizePlan({ state: 'ready' }).state, 'error')
  assert.equal(sanitizePlan({ state: 'wat', command: 'x' }).state, 'error')
})

test('findOpenedTerminal includes a new terminal and ignores the old one', async () => {
  assert.equal(findOpenedTerminal(new Set(['old']), [{ id: 'old', kind: 'terminal' }, { id: 'new', kind: 'terminal' }])?.id, 'new')
  assert.equal(findOpenedTerminal(new Set(['old']), [{ id: 'old', kind: 'terminal' }]), undefined)
})

test('the starter reserves a reveal launch without double-starting and exposes it only to its terminal', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-starter-'))
  const env = {
    ...process.env,
    HOME: join(root, 'home'),
    XDG_RUNTIME_DIR: root,
    XDG_CONFIG_HOME: join(root, 'config'),
    XDG_DATA_HOME: join(root, 'data'),
    XDG_STATE_HOME: join(root, 'state'),
    XDG_CACHE_HOME: join(root, 'cache'),
  }
  try {
    const starter = createStarter({
      packageRoot: PACKAGE_ROOT,
      env,
      paths: editorPaths(env, join(root, 'home')),
      seed: async () => ({ seeded: true }),
      live: async () => false,
    })
    const ready = await starter.launch('session-1', { terminalId: 'lazyvim-test' })
    assert.equal(ready.body.state, 'ready')
    assert.doesNotMatch(ready.body.command, /sudo (pacman|apt-get|dnf)/u)
    assert.deepEqual(starter.pending('session-1', 'lazyvim-test').body, ready.body)
    assert.equal(starter.pending('session-1', 'another-terminal').body.state, 'idle')
    assert.equal((await starter.launch('session-1')).body.state, 'starting')
    starter.cancel('session-1', 'lazyvim-test')
    assert.equal(starter.pending('session-1', 'lazyvim-test').body.state, 'idle')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('loadLaunchPlan forwards an optional terminal id', async () => {
  let request
  const reply = await loadLaunchPlan('abc', {
    terminalId: 'lazyvim-test',
    fetchImpl: async (url, init) => {
      request = { url, init }
      return new Response(JSON.stringify({ state: 'ready', command: 'nvim --listen /tmp/x', sessionId: 'abc' }), { status: 200 })
    },
  })
  assert.deepEqual(JSON.parse(request.init.body), { sessionId: 'abc', terminalId: 'lazyvim-test' })
  assert.equal(reply.plan.state, 'ready')
})

test('the bundled tools verify and appear in readiness', () => {
  const tools = resolveBundledTools({ packageRoot: PACKAGE_ROOT, platform: 'linux', arch: 'x64' })
  assert.equal(tools.tools.fzf.available, true)
  assert.equal(tools.tools.fzf.version, '0.76.0')
  assert.equal(tools.tools.fd.available, true)
  assert.equal(tools.tools.fd.version, '10.5.2')
  assert.equal(tools.tools['rust-analyzer'].available, true)
  assert.equal(tools.tools['rust-analyzer'].version, '2026-12-21')
  const report = readiness({ packageRoot: PACKAGE_ROOT, platform: 'linux', arch: 'x64' })
  const byId = Object.fromEntries(report.checks.map(check => [check.id, check]))
  assert.equal(byId.fzf.source, 'bundled')
  assert.equal(byId.fd.source, 'bundled')
  assert.equal(byId['rust-analyzer'].source, 'bundled')
  assert.equal(report.tools.fzf.available, true)
})

test('loadLaunchPlan posts the Session id and sanitizes the reply', async () => {
  let request
  const reply = await loadLaunchPlan('abc', {
    fetchImpl: async (url, init) => {
      request = { url, init }
      return new Response(JSON.stringify({ state: 'ready', command: 'nvim --listen /tmp/x', sessionId: 'abc' }), { status: 200 })
    },
  })
  assert.equal(request.url, '/dsh-lazyvim/launch')
  assert.equal(request.init.method, 'POST')
  assert.deepEqual(JSON.parse(request.init.body), { sessionId: 'abc' })
  assert.equal(reply.plan.state, 'ready')
})
