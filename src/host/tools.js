/** Host tools that operate on the Session's live Neovim editor. */
import { existsSync, realpathSync, statSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { EDIT_LUA, READ_LUA, SHOW_LUA } from './lua.js'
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
export async function showEditor({ socket, workspace, path, line, end_line, col, signal }) {
  const rangeStart = optionalInt(line, 'line') ?? 1
  const rangeEndInput = optionalInt(end_line, 'end_line')
  if (rangeEndInput !== undefined && rangeEndInput < rangeStart) throw new Error('end_line must not be before line')
  if (rangeEndInput !== undefined && rangeEndInput - rangeStart >= 400) throw new Error('preview range is limited to 400 lines')
  const target = resolveWorkspacePath(workspace, path)
  const start = rangeStart
  const end = rangeEndInput ?? null
  await connect(socket, signal)
  const result = await nvimLua(socket, SHOW_LUA, [target.path, start, end, optionalInt(col, 'col') ?? 1], { signal })
  return { ...result, relative_path: withRelative(target.root, target.path) }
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
 * @param {{ paths: ReturnType<import('./paths.js').editorPaths> }} options
 */
export function registerTools(scope, { paths }) {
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
      name: 'vim_show',
      description: 'Show a file or line range in the Session\'s live LazyVim editor in a read-only floating preview. It does not change the active buffer, cursor, selection or unsaved state.',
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
        return await showEditor({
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
      'vim_show creates a read-only preview without moving the active buffer or selection.',
      'vim_edit applies an explicit line-range change to the buffer and does not save. Tell the user that the change is unsaved and can be reviewed and undone in Neovim.',
      'These tools are scoped to this Session and its workspace; a second Session must not reach this editor.',
    ].join(' '),
  }), 'dsh-lazyvim: editor prompt')
}
