import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluate } from '../src/metrics.js'
import { predictBaseline } from '../src/baseline.js'

test('matrice de confusion', () => {
  const m = evaluate([1, 1, 0, 0], [true, false, true, false])
  assert.deepEqual([m.vp, m.fp, m.fn, m.vn], [1, 1, 1, 1])
  assert.equal(m.f1, 0.5)
})
test('référence : sous le seuil = à risque', () => {
  assert.equal(predictBaseline({ taux_recent: 0.4 }, 0.5), true)
  assert.equal(predictBaseline({ taux_recent: 0.6 }, 0.5), false)
})