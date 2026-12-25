/** Capture LazyHealth, filter the health buffer into a compact diagnostic. */
import { readiness } from './bundle.js'
import { isSocketLive, nvimLua } from './rpc.js'

export const HEALTH_LUA = String.raw`
local function close_health_tab(buf, before_tab)
  if buf == nil or not vim.api.nvim_buf_is_valid(buf) then return end
  local tabs = {}
  for _, tab in ipairs(vim.api.nvim_list_tabpages()) do
    for _, win in ipairs(vim.api.nvim_tabpage_list_wins(tab)) do
      if vim.api.nvim_win_is_valid(win) and vim.api.nvim_win_get_buf(win) == buf then
        if not vim.tbl_contains(tabs, tab) then tabs[#tabs+1] = tab end
      end
    end
  end
  if #tabs == 0 then return end
  if before_tab ~= nil and vim.api.nvim_tabpage_is_valid(before_tab) then
    vim.api.nvim_set_current_tabpage(before_tab)
  end
  for _, tab in ipairs(tabs) do
    if vim.api.nvim_tabpage_is_valid(tab) and tab ~= before_tab then
      vim.api.nvim_set_current_tabpage(tab)
      pcall(vim.cmd, 'tabclose')
    end
  end
  if before_tab ~= nil and vim.api.nvim_tabpage_is_valid(before_tab) then
    vim.api.nvim_set_current_tabpage(before_tab)
  end
end

local before_tab = vim.api.nvim_get_current_tabpage()
local async = require('vim.async')
local original_run = async.run
local check_done = false
local check_err = nil
async.run = function(name, fn, ...)
  local task = original_run(name, fn, ...)
  if name == 'checkhealth' then
    task:on_complete(function(err)
      check_done = true
      check_err = err
    end)
  end
  return task
end

local ok_cmd, cmd_err = pcall(vim.cmd, 'LazyHealth')
if not ok_cmd then
  ok_cmd, cmd_err = pcall(function()
    vim.cmd('Lazy! load all')
    vim.cmd('checkhealth')
  end)
end
local deadline = vim.uv.now() + 120000
while ok_cmd and not check_done and vim.uv.now() < deadline do vim.wait(200) end
async.run = original_run

local lines = {}
local b = vim.fn.bufnr('health://')
if b ~= -1 and vim.api.nvim_buf_is_valid(b) then
  lines = vim.api.nvim_buf_get_lines(b, 0, -1, false)
end
close_health_tab(b, before_tab)
if b ~= -1 and vim.api.nvim_buf_is_valid(b) then pcall(vim.api.nvim_buf_delete, b, { force = true }) end
if vim.api.nvim_tabpage_is_valid(before_tab) then vim.api.nvim_set_current_tabpage(before_tab) end

return vim.json.encode({
  ok = ok_cmd,
  complete = check_done,
  error = tostring(cmd_err or check_err or ''),
  lines = lines,
})
`

/** Run LazyHealth in the live editor and capture the health buffer. */
export async function captureHealth({ socket, signal, timeoutMs = 150_000 }) {
  return await nvimLua(socket, HEALTH_LUA, [], { timeoutMs, signal })
}

/**
 * Parse a Neovim health buffer. The health:// layout separates top-level
 * providers with ===== lines and reports findings as "- ✅ OK", "- ⚠️ WARNING",
 * "- ❌ ERROR" and "- ℹ️ INFO".
 * @param {string[]} lines
 */
export function parseHealth(lines) {
  const sections = []
  let current = null
  let i = 0
  while (i < lines.length) {
    const line = String(lines[i])
    if (/^={10,}$/u.test(line)) {
      let j = i + 1
      while (j < lines.length && String(lines[j]).trim() === '') j++
      const header = String(lines[j] ?? '').trim()
      const match = /^([^:]+):/u.exec(header)
      if (match !== null) {
        current = {
          name: match[1].trim(),
          header,
          ok: 0,
          warning: 0,
          error: 0,
          info: 0,
          findings: [],
        }
        sections.push(current)
        i = j
      }
    } else if (current !== null) {
      const match = /^\s*-\s+(✅|⚠️|❌|ℹ️)\s*(.*)$/u.exec(line)
      if (match !== null) {
        const icon = match[1]
        const rest = match[2].trim()
        const level = icon === '✅' ? 'ok' : icon === '⚠️' ? 'warning' : icon === '❌' ? 'error' : 'info'
        const message = rest.replace(/^(?:OK|WARNING|ERROR|INFO)\s*/u, '')
        current[level] += 1
        current.findings.push({ level, message })
      }
    }
    i++
  }
  const findings = sections.flatMap((section) => section.findings.map((finding) => ({ section: section.name, ...finding })))
  const counts = { ok: 0, warning: 0, error: 0, info: 0 }
  for (const section of sections) {
    counts.ok += section.ok
    counts.warning += section.warning
    counts.error += section.error
    counts.info += section.info
  }
  return { sections, findings, counts }
}

const NOISE = /(?:unknown filetype|overlaps with|overlaps |setup \{|no deprecated|up to date)/iu
const INFRA_SECTIONS = new Set(['vim.health', 'vim.pack', 'vim.provider', 'snacks', 'render-markdown', 'lazy'])
const ACTIONABLE = /(?:not (?:installed|found|available|supported|executable|downloaded|built|in \$PATH)|missing|unavailable|failed|could not|no .*found|no usable|must be in \$PATH|not in \$PATH|none of the tools|tool not found|absent|requires|conflict)/iu

/**
 * Findings that only describe the DSH core terminal and its missing optional
 * media tooling. They are real limitations, but not plugin problems; report
 * them as warnings instead of errors so a fresh profile stays green on errors.
 */
const TERMINAL_LIMITATIONS = new Map([
  ['vim.health', [/^Graphics protocol: not supported by this terminal\.$/u]],
  ['snacks', [
    /^None of the tools found: '(?:kitty|wezterm|ghostty|magick|convert|tectonic|pdflatex)'/u,
    /^Tool not found: '(?:gs|mmdc)'$/u,
    /^your terminal does not support the kitty graphics protocol$/u,
    /^`magick` is required to convert images\./u,
  ]],
])

function isTerminalLimitation(section, message) {
  return TERMINAL_LIMITATIONS.get(section)?.some((pattern) => pattern.test(message)) === true
}

function isIgnoredEnvironmentError(section, finding, findings) {
  if (isTerminalLimitation(section, finding.message)) return true
  return section === 'lazy'
    && /luarocks/u.test(finding.message)
    && findings.some((item) => item.level === 'ok' && /no plugins require `luarocks`/u.test(item.message))
}

function sectionHeader(section) {
  const counts = []
  if (section.warning > 0) counts.push(`${section.warning} ⚠️`)
  if (section.error > 0) counts.push(`${section.error} ❌`)
  if (section.info > 0) counts.push(`${section.info} ℹ️`)
  return `${section.name}: ${counts.length > 0 ? counts.join('  ') : '✅'}`
}

/**
 * Downgrade known DSH-terminal limitations from errors to warnings without
 * hiding findings from a different section, or any other error.
 * @param {ReturnType<typeof parseHealth>} parsed
 */
export function reclassifyEnvironmentErrors(parsed) {
  const sections = parsed.sections.map((section) => {
    let changed = 0
    const findings = section.findings.map((finding) => {
      if (finding.level !== 'error' || !isIgnoredEnvironmentError(section.name, finding, section.findings)) return finding
      changed += 1
      return { ...finding, level: 'warning' }
    })
    if (changed === 0) return section
    const next = {
      ...section,
      findings,
      error: section.error - changed,
      warning: section.warning + changed,
    }
    return { ...next, header: sectionHeader(next) }
  })
  const counts = { ok: 0, warning: 0, error: 0, info: 0 }
  for (const section of sections) {
    counts.ok += section.ok
    counts.warning += section.warning
    counts.error += section.error
    counts.info += section.info
  }
  return {
    sections,
    findings: sections.flatMap((section) => section.findings.map((finding) => ({ section: section.name, ...finding }))),
    counts,
  }
}

/** Return non-OK findings that are errors or look actionable, without known noise. */
export function notableFindings(findings) {
  return findings.filter((finding) => finding.level === 'warning' || finding.level === 'error')
    .filter((finding) => !INFRA_SECTIONS.has(finding.section))
    .filter((finding) => finding.level === 'error' || (ACTIONABLE.test(finding.message) && !NOISE.test(finding.message)))
}

/**
 * @param {{socket: string, packageRoot: string, env?: NodeJS.ProcessEnv, section?: string, signal?: AbortSignal}} options
 */
export async function healthReport({ socket, packageRoot, env = process.env, section, signal }) {
  const staticReadiness = readiness({ packageRoot, env })
  const required = staticReadiness.checks.filter((check) => check.required)
  const coreBase = {
    readiness: required.map(({ id, label, ok, source, detail }) => {
      const check = { id, label, ok }
      if (source !== undefined) check.source = source
      if (detail !== undefined) check.detail = detail
      return check
    }),
  }
  if (!(await isSocketLive(socket, { signal }))) {
    return {
      editor: 'not-running',
      complete: false,
      core: { ok: false, ...coreBase },
      summary: { warning: 0, error: 0, ok: 0, info: 0, sections: 0 },
      sections: [],
      notable: [],
      notable_total: 0,
    }
  }
  const capture = await captureHealth({ socket, signal })
  if (capture?.ok !== true) {
    return {
      editor: 'running',
      complete: false,
      error: capture?.error ?? 'LazyHealth failed',
      core: { ok: false, ...coreBase },
      summary: { warning: 0, error: 0, ok: 0, info: 0, sections: 0 },
      sections: [],
      notable: [],
      notable_total: 0,
    }
  }
  const parsed = reclassifyEnvironmentErrors(parseHealth(Array.isArray(capture.lines) ? capture.lines : []))
  const lazyvim = parsed.sections.find((s) => s.name === 'lazyvim')
  const coreOk = Boolean(lazyvim) && lazyvim.warning === 0 && lazyvim.error === 0 && required.every((check) => check.ok)
  const notable = notableFindings(parsed.findings)
  const sectionView = parsed.sections
    .filter((s) => s.warning > 0 || s.error > 0)
    .map(({ name, header, ok, warning, error, info }) => ({ name, header, ok, warning, error, info }))
  const details = section === undefined
    ? undefined
    : {
        section: parsed.sections.find((s) => s.name === section)?.name ?? section,
        findings: parsed.sections.find((s) => s.name === section)?.findings ?? [],
      }
  return {
    editor: 'running',
    complete: capture.complete === true,
    lines: Array.isArray(capture.lines) ? capture.lines.length : 0,
    core: {
      ok: coreOk && capture.complete === true,
      lazyvim: lazyvim === undefined ? null : { ok: lazyvim.warning === 0 && lazyvim.error === 0, warning: lazyvim.warning, error: lazyvim.error },
      ...coreBase,
    },
    summary: { ...parsed.counts, sections: parsed.sections.length },
    sections: sectionView,
    notable: notable.slice(0, 40),
    notable_total: notable.length,
    ...(details === undefined ? {} : details),
  }
}
