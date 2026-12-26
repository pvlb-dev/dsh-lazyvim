import test from 'node:test'
import assert from 'node:assert/strict'
import { findOpenedTerminal, launchLazygit } from '../src/client/lazygit/launcher.js'

function createView(initial) {
  let state = initial
  const listeners = new Set()
  return {
    id: 'view-1',
    state: {
      getSnapshot: () => state,
      subscribe(listener) {
        listeners.add(listener)
        return () => { listeners.delete(listener) }
      },
    },
    renames: [],
    writes: [],
    set(next) {
      state = next
      for (const listener of listeners) listener()
    },
    async rename(title) { this.renames.push(title) },
    write(data, typed) { this.writes.push({ data, typed }) },
  }
}

test('the new terminal tab is selected from the sidebar inventory', () => {
  const tabs = [
    { id: 'old', kind: 'terminal' },
    { id: 'other', kind: 'files' },
    { id: 'new', kind: 'terminal', contentId: 'c-new' },
  ]
  assert.equal(findOpenedTerminal(new Set(['old']), tabs)?.id, 'new')
  assert.equal(findOpenedTerminal(new Set(['old', 'new']), tabs), undefined)
})

test('the launcher renames the core terminal and sends lazygit once when it is ready', async () => {
  const view = createView({
    phase: 'connecting',
    writable: false,
    info: { state: 'running' },
  })
  let viewedWith
  const commands = []
  const cleanup = await launchLazygit({
    sessionId: 's1',
    before: new Set(['old']),
    sidebarRight: {
      tabsIn: () => [
        { id: 'old', kind: 'terminal' },
        { id: 'new', kind: 'terminal', contentId: 'c-new' },
      ],
    },
    webTerminals: {
      view: (...args) => { viewedWith = args; return view },
    },
    title: 'Lazygit',
    loadStatus: async () => ({ path: '/opt/lazygit', installHint: 'sudo pacman -S lazygit' }),
    buildCommand: (path, hint) => {
      commands.push({ path, hint })
      return 'LAUNCH'
    },
  })

  assert.deepEqual(viewedWith, ['s1', 'new', 'c-new'])
  assert.deepEqual(view.renames, ['Lazygit'])
  assert.deepEqual(view.writes, [])
  assert.deepEqual(commands, [])

  view.set({ phase: 'connected', writable: true, info: { state: 'running' } })
  assert.deepEqual(view.writes, [{ data: 'LAUNCH\r', typed: false }])
  assert.deepEqual(commands, [{ path: '/opt/lazygit', hint: 'sudo pacman -S lazygit' }])
  view.set({ phase: 'connected', writable: true, info: { state: 'running' } })
  assert.equal(view.writes.length, 1, 'a reconnect must not send a second command')
  assert.equal(typeof cleanup, 'function')
})

test('a launcher with no newly opened terminal does not touch a view', async () => {
  let viewed = false
  const result = await launchLazygit({
    sessionId: 's1',
    before: new Set(['old']),
    sidebarRight: { tabsIn: () => [{ id: 'old', kind: 'terminal' }] },
    webTerminals: { view: () => { viewed = true } },
    title: 'Lazygit',
    loadStatus: async () => ({ path: null, installHint: null }),
    buildCommand: () => 'LAUNCH',
  })
  assert.equal(result, false)
  assert.equal(viewed, false)
})

test('a missing terminal is not renamed and release follows a close', async () => {
  const view = createView({ phase: 'connecting', writable: false, info: undefined })
  const cleanup = await launchLazygit({
    sessionId: 's1',
    before: new Set(),
    sidebarRight: {
      tabsIn: () => [{ id: 'new', kind: 'terminal', contentId: 'c-new' }],
    },
    webTerminals: { view: () => view },
    title: 'Lazygit',
    loadStatus: async () => ({ path: null, installHint: null }),
    buildCommand: () => 'LAUNCH',
  })
  assert.deepEqual(view.renames, [])
  view.set({ phase: 'closed', writable: false, info: undefined })
  assert.equal(typeof cleanup, 'function')
  assert.doesNotThrow(() => cleanup())
})
