import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import test from 'node:test'
import { resolveBundledNvim } from '../src/host/bundle.js'
import { isSocketLive, nvimRequest } from '../src/host/rpc.js'
import { keysendEditor } from '../src/host/tools.js'

const nvim = resolveBundledNvim({ packageRoot: new URL('../', import.meta.url).pathname, platform: 'linux', arch: 'x64' })

async function waitForSocket(path, timeoutMs = 10_000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await isSocketLive(path)) return
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  throw new Error('Neovim socket did not appear')
}

const FAKE_TRIGGER = String.raw`
local buf = vim.api.nvim_get_current_buf()
local function install()
  vim.keymap.set('n', 'g', function() end, {
    buffer = buf,
    nowait = true,
    desc = 'fake which-key-trigger',
  })
end
install()
local triggers = { _triggers = {} }
triggers._triggers['test'] = { buf = buf, mode = 'n', keys = 'g' }
function triggers.del(trigger)
  pcall(vim.keymap.del, trigger.mode, trigger.keys, { buffer = trigger.buf })
end
function triggers.add(trigger)
  vim.keymap.set(trigger.mode, trigger.keys, function() end, {
    buffer = trigger.buf,
    nowait = true,
    desc = 'fake which-key-trigger',
  })
end
package.loaded['which-key.triggers'] = triggers
`

test('vim_keysend feeds batched keys past a which-key prefix trigger', { skip: nvim.available ? false : nvim.reason }, async () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-lazyvim-keysend-'))
  const socket = join(root, 'editor.sock')
  const file = join(root, 'sample.txt')
  const env = {
    ...process.env,
    HOME: join(root, 'home'),
    XDG_CONFIG_HOME: join(root, 'config'),
    XDG_DATA_HOME: join(root, 'data'),
    XDG_STATE_HOME: join(root, 'state'),
    XDG_CACHE_HOME: join(root, 'cache'),
  }
  writeFileSync(file, Array.from({ length: 400 }, (_, index) => `line ${index + 1}`).join('\n') + '\n')
  const child = spawn(nvim.path, ['--headless', '--listen', socket, '-u', 'NONE', '-i', 'NONE', '-n', file], {
    env,
    stdio: 'ignore',
  })
  try {
    await waitForSocket(socket)
    await nvimRequest(socket, 'nvim_win_set_cursor', [0, [100, 0]])
    await nvimRequest(socket, 'nvim_exec_lua', [FAKE_TRIGGER, []])

    await keysendEditor({ socket, keys: '<Esc>gg50j' })

    assert.deepEqual(await nvimRequest(socket, 'nvim_win_get_cursor', [0]), [51, 0])
    assert.equal(await nvimRequest(socket, 'nvim_exec_lua', [
      "return vim.fn.maparg('g', 'n', false, true) ~= vim.empty_dict()",
      [],
    ]), true)
  } finally {
    child.kill('SIGTERM')
    rmSync(root, { recursive: true, force: true })
  }
})
