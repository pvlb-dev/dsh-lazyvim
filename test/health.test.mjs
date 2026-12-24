import assert from 'node:assert/strict'
import test from 'node:test'
import { notableFindings, parseHealth } from '../src/host/health.js'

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
