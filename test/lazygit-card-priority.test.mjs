import assert from 'node:assert/strict'
import test from 'node:test'

import { GUIDE_CARD_PRIORITY } from '../src/client/lazygit/ids.js'

test('the standalone guide card stays a shadowable fallback', () => {
  assert.equal(GUIDE_CARD_PRIORITY, 1)
})
