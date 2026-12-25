import assert from 'node:assert/strict'
import test from 'node:test'
import { notableFindings, parseHealth, reclassifyEnvironmentErrors } from '../src/host/health.js'

const sample = [
  '==============================================================================',
  'vim.health: 1 ❌',
  '- ❌ ERROR Graphics protocol: not supported by this terminal.',
  '==============================================================================',
  'lazyvim: ✅',
  '- ✅ OK Neovim >= 0.11.2',
  '- ✅ OK `git` is installed',
  '==============================================================================',
  'mason: 2 ⚠️',
  '- ⚠️ WARNING rust-analyzer: not found',
  "- ⚠️ WARNING Unknown filetype 'yaml'",
  '==============================================================================',
  'rustaceanvim: 1 ❌',
  '- ❌ ERROR rust-analyzer: not found',
  '==============================================================================',
  'which-key: 1 ⚠️',
  '- ⚠️ WARNING Mappings overlap with another mapping',
]

test('health parser summarises sections and filters notable findings', () => {
  const parsed = parseHealth(sample)
  assert.equal(parsed.sections.length, 5)
  assert.deepEqual(parsed.counts, { ok: 2, warning: 3, error: 2, info: 0 })
  const lazy = parsed.sections.find((section) => section.name === 'lazyvim')
  assert.equal(lazy.error, 0)
  assert.equal(lazy.warning, 0)
  const notable = notableFindings(parsed.findings)
  assert.ok(notable.some((finding) => finding.message.includes('rust-analyzer')))
  assert.ok(!notable.some((finding) => finding.message.includes('Unknown filetype')))
  assert.ok(!notable.some((finding) => finding.message.includes('overlap')))
  assert.ok(notable.some((finding) => finding.section === 'rustaceanvim' && finding.level === 'error'))
  assert.ok(!notable.some((finding) => finding.section === 'vim.health'))
})

test('known DSH terminal limitations are warnings, not errors', () => {
  const raw = parseHealth([
    '==============================================================================',
    'vim.health: 1 ❌',
    '- ❌ ERROR Graphics protocol: not supported by this terminal.',
    '==============================================================================',
    'snacks: 5 ❌',
    "- ❌ ERROR None of the tools found: 'kitty', 'wezterm', 'ghostty'",
    "- ❌ ERROR Tool not found: 'gs'",
    "- ❌ ERROR None of the tools found: 'tectonic', 'pdflatex'",
    "- ❌ ERROR Tool not found: 'mmdc'",
    '- ❌ ERROR your terminal does not support the kitty graphics protocol',
    '==============================================================================',
    'lazy: 1 ❌',
    '- ❌ ERROR {/home/test/.local/share/dsh-lazyvim/lazy-rocks/hererocks/bin/luarocks} not installed',
  ])
  const parsed = reclassifyEnvironmentErrors(raw)
  assert.deepEqual(raw.counts, { ok: 0, warning: 0, error: 7, info: 0 })
  assert.deepEqual(parsed.counts, { ok: 0, warning: 6, error: 1, info: 0 })
  const vim = parsed.sections.find((section) => section.name === 'vim.health')
  assert.equal(vim.error, 0)
  assert.equal(vim.warning, 1)
  assert.match(vim.header, /1 ⚠️/u)
  const snacks = parsed.sections.find((section) => section.name === 'snacks')
  assert.equal(snacks.error, 0)
  assert.equal(snacks.warning, 5)
  assert.ok(snacks.findings.every((finding) => finding.level === 'warning'))
  const lazy = parsed.sections.find((section) => section.name === 'lazy')
  assert.equal(lazy.error, 1)
})

test('missing luarocks is only ignored when no plugin requires it', () => {
  const raw = parseHealth([
    '==============================================================================',
    'lazy: 1 ❌',
    '- ✅ OK no plugins require `luarocks`, so you can ignore any warnings below',
    '- ❌ ERROR {/home/test/.local/share/dsh-lazyvim/lazy-rocks/hererocks/bin/luarocks} not installed',
    '==============================================================================',
    'lazy: 1 ❌',
    '- ❌ ERROR {/home/test/.local/share/dsh-lazyvim/lazy-rocks/hererocks/bin/luarocks} not installed',
  ])
  const parsed = reclassifyEnvironmentErrors(raw)
  assert.equal(parsed.sections[0].error, 0)
  assert.equal(parsed.sections[0].warning, 1)
  assert.equal(parsed.sections[1].error, 1)
})
