/** Host tools that operate on the Session's live Neovim editor. */
import { existsSync, realpathSync, statSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { EDIT_LUA, NOTIFY_LUA, READ_LUA, SHOW_LUA } from './lua.js'
import { isSocketLive, nvimLua } from './rpc.js'
import { isInside, sessionSocketPath } from './paths.js'

const OUTPUT = {
  schema: { type: 'object', additionalProperties: true },
  render(_args, value) {
    return [{ type: 'text', text: JSON.stringify(value, null, 2) }]
  },
}

export const NO_EDITOR = 'LazyVim editor is not running in this Session.'
const MAX_SELECTION = 20_000

function requireString(value, name, { max = 4096 } = {}) {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`${name} must be a non-empty string`)
  if (value.length > max) throw new Error(`${name} is too long`)
  return value
}

function optionalInt(value, name, { min = 1, max = 10_000_000 } = {}) {
  if (value === undefined || value === null) return undefined
  if (!Number.isInteger(value) || value < min || value > max) throw new Error(`${name} must be an integer from ${min} to ${max}`)
  return value
}

function requiredInt(value, name) {
  const parsed = optionalInt(value, name)
  if (parsed === undefined) throw new Error(`${name} is required`)
  return parsed
}

/**
 * Resolve an untrusted path, following an existing target and the real parent
 * for a not-yet-existing file. This rejects symlinks that escape the workspace.
 */
export function resolveWorkspacePath(workspace, input, { mustExist = false } = {}) {
  if (typeof workspace !== 'string' || workspace.length === 0) throw new Error('Session workspace is unavailable')
  if (typeof input !== 'string' || input.length === 0) throw new Error('path must be a non-empty string')
  const root = realpathSync(workspace)
  const candidate = isAbsolute(input) ? resolve(input) : resolve(root, input)
  let canonical
  if (existsSync(candidate)) {
    canonical = realpathSync(candidate)
  } else {
    const parent = realpathSync(dirname(candidate))
    canonical = join(parent, basename(candidate))
    if (mustExist) throw new Error(`not found: ${input}`)
  }
  if (!isInside(root, canonical)) throw new Error('path is outside this Session workspace')
  return { root, path: canonical }
}

function withRelative(root, absolute) {
  const rel = relative(root, absolute)
  return rel.length === 0 ? '.' : rel
}

function diffFor(path, start, removed, added) {
  return [
    `--- a/${path}`,
    `+++ b/${path}`,
    `@@ -${start},${removed.length} +${start},${added.length} @@`,
    ...removed.map((line) => `-${line}`),
    ...added.map((line) => `+${line}`),
  ].join('\n')
}

async function connect(socket, signal) {
  if (!(await isSocketLive(socket, { signal }))) throw new Error(NO_EDITOR)
}

/**
 * @param {{ socket: string, workspace: string, signal?: AbortSignal }} options
 */
export async function readEditor({ socket, workspace, signal }) {
  await connect(socket, signal)
  const value = await nvimLua(socket, READ_LUA, [], { signal })
  if (typeof value?.path !== 'string' || value.path.length === 0) throw new Error('the active buffer has no file path')
  const { root, path } = resolveWorkspacePath(workspace, value.path)
  if (statSync(path).isDirectory()) throw new Error('the active buffer is a directory (file explorer); open a file first')
  return {
    path,
    relative_path: withRelative(root, path),
    modified: value.modified === true,
    filetype: value.filetype ?? '',
    mode: value.mode ?? '',
    cursor: value.cursor,
    line_count: value.line_count,
    current_line: typeof value.current_line === 'string' ? value.current_line.slice(0, 2000) : '',
    selection: value.selection ?? null,
    diagnostics: Array.isArray(value.diagnostics) ? value.diagnostics.slice(0, 20) : [],
    diagnostic_total: Number.isInteger(value.diagnostic_total) ? value.diagnostic_total : 0,
  }
}

/**
 * @param {{ socket: string, workspace: string, path: string, line?: number, end_line?: number, col?: number, signal?: AbortSignal }} options
 */
export async function notifyEditor({ socket, workspace, path, line, end_line, col, signal }) {
  const rangeStart = optionalInt(line, 'line') ?? 1
  const rangeEndInput = optionalInt(end_line, 'end_line')
  if (rangeEndInput !== undefined && rangeEndInput < rangeStart) throw new Error('end_line must not be before line')
  if (rangeEndInput !== undefined && rangeEndInput - rangeStart >= 400) throw new Error('preview range is limited to 400 lines')
  const target = resolveWorkspacePath(workspace, path)
  const start = rangeStart
  const end = rangeEndInput ?? null
  await connect(socket, signal)
  const result = await nvimLua(socket, NOTIFY_LUA, [target.path, start, end, optionalInt(col, 'col') ?? 1], { signal })
  return { ...result, relative_path: withRelative(target.root, target.path) }
}

/**
 * @param {{ socket: string, workspace: string, path: string, line: number, end_line?: number, col?: number, signal?: AbortSignal }} options
 */
export async function showEditor({ socket, workspace, path, line, end_line, col, signal }) {
  const start = requiredInt(line, 'line')
  const rangeEndInput = optionalInt(end_line, 'end_line')
  if (rangeEndInput !== undefined && rangeEndInput < start) throw new Error('end_line must not be before line')
  if (rangeEndInput !== undefined && rangeEndInput - start >= 400) throw new Error('reveal range is limited to 400 lines')
  const target = resolveWorkspacePath(workspace, path, { mustExist: true })
  if (statSync(target.path).isDirectory()) throw new Error('path is a directory')
  await connect(socket, signal)
  const result = await nvimLua(socket, SHOW_LUA, [
    target.path,
    start,
    rangeEndInput ?? start,
    optionalInt(col, 'col') ?? 1,
  ], { signal })
  return { ...result, path: target.path, relative_path: withRelative(target.root, target.path) }
}

/**
 * @param {{ socket: string, workspace: string, path: string, start_line: number, end_line: number, lines: string[], signal?: AbortSignal }} options
 */
export async function editEditor({ socket, workspace, path, start_line, end_line, lines, signal }) {
  if (typeof start_line !== 'number' || !Number.isInteger(start_line) || start_line < 1) throw new Error('start_line must be a positive integer')
  if (typeof end_line !== 'number' || !Number.isInteger(end_line) || end_line < start_line) throw new Error('end_line must be an integer not before start_line')
  if (!Array.isArray(lines) || lines.length > 1000 || !lines.every((line) => typeof line === 'string')) {
    throw new Error('lines must be an array of at most 1000 strings')
  }
  if (lines.some((line) => line.length > 100_000)) throw new Error('a replacement line is too long')
  const target = resolveWorkspacePath(workspace, path)
  if (existsSync(target.path) && statSync(target.path).isDirectory()) throw new Error('path is a directory')
  await connect(socket, signal)
  const result = await nvimLua(socket, EDIT_LUA, [target.path, start_line, end_line, lines], { signal })
  const rel = withRelative(target.root, target.path)
  return {
    ...result,
    path: target.path,
    relative_path: rel,
    diff: diffFor(rel, start_line, result.removed ?? [], result.added ?? []),
    saved: false,
  }
}

/**
 * Register the three tools and the short prompt section.
 * @param {any} scope service-bearing context
 * @param {{ paths: ReturnType<import('./paths.js').editorPaths>, starter?: ReturnType<import('./starter.js').createStarter> }} options
 */
export function registerTools(scope, { paths, starter }) {
  const socketFor = (exec) => {
    const session = exec.agent?.session
    if (session === undefined) throw new Error('vim tools require an agent Session')
    return sessionSocketPath(session.id, paths)
  }
  const workspaceFor = (exec) => {
    const session = exec.agent?.session
    if (session === undefined) throw new Error('vim tools require an agent Session')
    return scope.workingDirectory.get(session)
  }

  const startForShow = async (exec, socket) => {
    const session = exec.agent?.session
    if (session === undefined) throw new Error('vim tools require an agent Session')
    if (scope.typertGateway?.hasLiveClient?.() !== true) {
      throw new Error('LazyVim is not running and no Web client is open to start it.')
    }
    if (starter === undefined || scope.terminalController === undefined) {
      throw new Error('LazyVim cannot be started from this Host.')
    }
    const terminalId = `lazyvim-${randomUUID()}`
    const plan = await starter.launch(session.id, { terminalId })
    if (plan.body.state === 'live') return
    if (plan.body.state === 'missing') throw new Error('Neovim is not available, so LazyVim cannot be started.')
    if (plan.body.state !== 'ready') throw new Error('A LazyVim start is already in progress. Try again shortly.')
    const environment = await scope.terminalController.environment(exec.agent, exec.signal)
    try {
      await scope.terminalController.create(exec.agent, {
        id: terminalId,
        cols: Math.min(120, environment.maxCols),
        rows: Math.min(32, environment.maxRows),
      }, exec.signal)
    } catch (error) {
      starter.cancel(session.id, terminalId)
      throw error
    }
    const deadline = Date.now() + 25_000
    while (Date.now() < deadline) {
      if (await isSocketLive(socket, { signal: exec.signal })) return
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
    throw new Error('LazyVim did not become ready in time. The terminal was opened; open LazyVim there or use the guide.')
  }

  const definitions = [
    {
      name: 'vim_read',
      description: 'Read the Session\'s live LazyVim editor: active file, cursor, visual selection and LSP diagnostics. Use when the user refers to what they see or selected. It never changes the editor.',
      parameters: { type: 'object', additionalProperties: false, properties: {} },
      output: OUTPUT,
      timeoutMs: 10_000,
      async execute(_args, exec) {
        return await readEditor({ socket: socketFor(exec), workspace: workspaceFor(exec), signal: exec.signal })
      },
    },
    {
      name: 'vim_notify',
      description: 'Notify the Session\'s live LazyVim editor with a read-only floating preview of a file or line range. It does not change the active buffer, cursor, selection or unsaved state. Use vim_show when the person should be taken to the real file.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['path'],
        properties: {
          path: { type: 'string', description: 'Path inside the Session workspace, absolute or relative.' },
          line: { type: 'integer', minimum: 1, description: 'First line to preview (default 1).' },
          end_line: { type: 'integer', minimum: 1, description: 'Last line to preview (default line + 79, at most 400 lines).' },
          col: { type: 'integer', minimum: 1, description: 'Column to note in the result; the preview itself is read-only.' },
        },
      },
      output: OUTPUT,
      timeoutMs: 10_000,
      async execute(args, exec) {
        return await notifyEditor({
          socket: socketFor(exec),
          workspace: workspaceFor(exec),
          path: requireString(args?.path, 'path'),
          line: args?.line,
          end_line: args?.end_line,
          col: args?.col,
          signal: exec.signal,
        })
      },
    },
    {
      name: 'vim_show',
      description: 'Show a file and line range in the Session\'s LazyVim editor in a new tab: the current tab, window, cursor and unsaved buffer state stay untouched. Put the cursor at the line and highlight the range. If no editor is live, starts LazyVim in a new core terminal tab when the Web client is open. This intentionally changes focus and leaves visual/insert mode; it never changes buffer text or saves. Use vim_notify for a non-intrusive floating preview.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['path', 'line'],
        properties: {
          path: { type: 'string', description: 'Path inside the Session workspace, absolute or relative.' },
          line: { type: 'integer', minimum: 1, description: 'Line to focus (1-based).' },
          end_line: { type: 'integer', minimum: 1, description: 'Last line to mark (default line, at most 400 lines from line).' },
          col: { type: 'integer', minimum: 1, description: 'Column to focus (1-based, clamped to the line).' },
        },
      },
      output: OUTPUT,
      timeoutMs: 45_000,
      async execute(args, exec) {
        const socket = socketFor(exec)
        const workspace = workspaceFor(exec)
        const request = {
          socket,
          workspace,
          path: requireString(args?.path, 'path'),
          line: requiredInt(args?.line, 'line'),
          end_line: args?.end_line,
          col: args?.col,
          signal: exec.signal,
        }
        try {
          return await showEditor(request)
        } catch (error) {
          if (!(error instanceof Error) || error.message !== NO_EDITOR) throw error
          await startForShow(exec, socket)
          return await showEditor(request)
        }
      },
    },
    {
      name: 'vim_edit',
      description: 'Replace an inclusive line range in a file in the Session\'s live LazyVim editor. The edit is applied to the buffer, undoable with Neovim\'s undo, and is not saved; the user must review and save. Returns a diff.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['path', 'start_line', 'end_line', 'lines'],
        properties: {
          path: { type: 'string', description: 'Path inside the Session workspace, absolute or relative.' },
          start_line: { type: 'integer', minimum: 1, description: 'First line to replace, 1-based.' },
          end_line: { type: 'integer', minimum: 1, description: 'Last line to replace, inclusive.' },
          lines: { type: 'array', items: { type: 'string' }, description: 'Replacement lines. An empty array deletes the range.' },
        },
      },
      output: OUTPUT,
      timeoutMs: 10_000,
      async execute(args, exec) {
        return await editEditor({
          socket: socketFor(exec),
          workspace: workspaceFor(exec),
          path: requireString(args?.path, 'path'),
          start_line: requiredInt(args?.start_line, 'start_line'),
          end_line: requiredInt(args?.end_line, 'end_line'),
          lines: args?.lines,
          signal: exec.signal,
        })
      },
    },
  ]

  for (const definition of definitions) {
    scope.effect(() => scope.tools.register(definition), `dsh-lazyvim: tool ${definition.name}`)
  }

  scope.effect(() => scope.systemPrompt.section({
    name: 'dsh-lazyvim:editor',
    order: 2250,
    text: [
      'The Session can have a live LazyVim/Neovim editor.',
      'Use vim_read when the user refers to the file or selection they are looking at; it reads that editor, not a generic file.',
      'vim_notify creates a read-only preview without moving the active buffer or selection. Use vim_show when you want the person to look at a specific place: it opens that file in a new tab in the real editor (leaving the current tab untouched), moves the cursor and highlights the range, intentionally leaving visual/insert mode. If no editor is live, vim_show starts LazyVim in a new core terminal tab when the Web client is open.',
      'vim_edit applies an explicit line-range change to the buffer and does not save. Tell the user that the change is unsaved and can be reviewed and undone in Neovim.',
      'These tools are scoped to this Session and its workspace; a second Session must not reach this editor.',
    ].join(' '),
  }), 'dsh-lazyvim: editor prompt')
}
