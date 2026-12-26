import assert from 'node:assert/strict'
import test from 'node:test'

import { de, en } from '../src/client/lazygit/locales.js'

test('the English and German locales define the same keys', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(de).sort())
})

test('every locale entry is non-empty', () => {
  for (const [key, value] of [...Object.entries(en), ...Object.entries(de)]) {
    assert.equal(typeof value, 'string', `${key} is not a string`)
    assert.ok(value.trim().length > 0, `${key} is empty`)
  }
})
