import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import test from 'node:test'
import { resolveBundledNvim } from '../src/host/bundle.js'
import { isSocketLive, nvimRequest } from '../src/host/rpc.js'
import { editEditor, notifyEditor, readEditor, showEditor } from '../src/host/tools.js'

const nvim = resolveBundledNvim({ packageRoot: new URL('../', import.meta.url).pathname, platform: 'linux', arch: 'x64' })

async function waitForSocket(path, timeoutMs = 10_000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await isSocketLive(path)) return
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  throw new Error('Neovim socket did not appear')
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

test('live editor tools work against bundled Neovim', { skip: nvim.available ? false : nvim.reason }, async () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-editor-'))
  const workspace = join(root, 'workspace')
  const socket = join(root, 'editor.sock')
  const file = join(workspace, 'sample.lua')
  const other = join(workspace, 'other.lua')
  const outside = join(root, 'outside.lua')
  const env = {
    ...process.env,
    HOME: join(root, 'home'),
    XDG_CONFIG_HOME: join(root, 'config'),
    XDG_DATA_HOME: join(root, 'data'),
    XDG_STATE_HOME: join(root, 'state'),
    XDG_CACHE_HOME: join(root, 'cache'),
  }
  mkdirSync(workspace, { recursive: true })
  writeFileSync(file, 'one\ntwo\nthree\nfour\n')
  writeFileSync(other, 'alpha\nbeta\n')
  writeFileSync(outside, 'secret\n')
  const child = spawn(nvim.path, ['--headless', '--listen', socket, '-u', 'NONE', '-i', 'NONE', '-n', file], {
    env,
    stdio: 'ignore',
  })
  try {
    await waitForSocket(socket)

    const initial = await readEditor({ socket, workspace })
    assert.equal(initial.path, file)
    assert.equal(initial.mode, 'n')
    assert.equal(initial.cursor.line, 1)
    assert.equal(initial.current_line, 'one')

    await nvimRequest(socket, 'nvim_input', ['Vjj'])
    await delay(150)
    const selected = await readEditor({ socket, workspace })
    assert.match(selected.mode, /^[vV]/u)
    assert.equal(selected.selection?.start_line, 1)
    assert.equal(selected.selection?.end_line, 3)
    assert.match(selected.selection?.text ?? '', /one\ntwo\nthree/u)

    const shown = await notifyEditor({ socket, workspace, path: other, line: 1, end_line: 2 })
    assert.equal(shown.shown, true)
    const afterShow = await readEditor({ socket, workspace })
    assert.equal(afterShow.mode, selected.mode)
    assert.equal(afterShow.cursor.line, selected.cursor.line)
    assert.deepEqual(afterShow.selection, selected.selection)

    await nvimRequest(socket, 'nvim_input', ['<Esc>'])
    await delay(100)

    const beforeDisk = readFileSync(file, 'utf8')
    const edit = await editEditor({
      socket,
      workspace,
      path: file,
      start_line: 2,
      end_line: 2,
      lines: ['TWO CHANGED'],
    })
    assert.equal(edit.modified, true)
    assert.equal(edit.saved, false)
    assert.match(edit.diff, /-two\n\+TWO CHANGED/u)
    assert.equal(readFileSync(file, 'utf8'), beforeDisk)

    const afterEdit = await readEditor({ socket, workspace })
    assert.equal(afterEdit.modified, true)
    assert.deepEqual(await nvimRequest(socket, 'nvim_buf_get_lines', [0, 0, -1, false]), ['one', 'TWO CHANGED', 'three', 'four'])
    await nvimRequest(socket, 'nvim_command', ['undo'])
    const afterUndo = await readEditor({ socket, workspace })
    assert.equal(afterUndo.modified, false)
    assert.deepEqual(await nvimRequest(socket, 'nvim_buf_get_lines', [0, 0, -1, false]), ['one', 'two', 'three', 'four'])

    await assert.rejects(() => notifyEditor({ socket, workspace, path: outside }), /outside this Session workspace/u)
    await assert.rejects(() => editEditor({ socket, workspace, path: outside, start_line: 1, end_line: 1, lines: [] }), /outside this Session workspace/u)

    const otherBefore = readFileSync(other, 'utf8')
    const revealed = await showEditor({ socket, workspace, path: other, line: 2, end_line: 2, col: 3 })
    assert.equal(revealed.opened, true)
    assert.equal(revealed.marked, true)
    assert.equal(revealed.focused, true)
    assert.equal(revealed.relative_path, 'other.lua')
    assert.equal(await nvimRequest(socket, 'nvim_exec_lua', ['return _G.__dsh_lazyvim_preview == nil', []]), true)
    const activeAfterReveal = await readEditor({ socket, workspace })
    assert.equal(activeAfterReveal.path, other)
    assert.equal(activeAfterReveal.cursor.line, 2)
    assert.equal(activeAfterReveal.mode, 'n')
    const buffer = await nvimRequest(socket, 'nvim_get_current_buf', [])
    const namespaces = await nvimRequest(socket, 'nvim_get_namespaces', [])
    const marks = await nvimRequest(socket, 'nvim_buf_get_extmarks', [buffer, namespaces['dsh-lazyvim-reveal'], 0, -1, {}])
    assert.equal(marks.length, 1)
    assert.equal(readFileSync(other, 'utf8'), otherBefore)

    const switched = await showEditor({ socket, workspace, path: file, line: 3 })
    assert.equal(switched.opened, false)
    const returned = await readEditor({ socket, workspace })
    assert.equal(returned.path, file)
    assert.equal(returned.cursor.line, 3)

    await assert.rejects(() => showEditor({ socket, workspace, path: outside, line: 1 }), /outside this Session workspace/u)
    await assert.rejects(() => showEditor({ socket, workspace, path: join(workspace, 'missing.lua'), line: 1 }), /not found/u)
  } finally {
    child.kill('SIGTERM')
    await delay(100)
    child.kill('SIGKILL')
    rmSync(root, { recursive: true, force: true })
  }
})
