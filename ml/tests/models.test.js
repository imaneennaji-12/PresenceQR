import { test } from 'node:test'
import assert from 'node:assert/strict'
import { train, predict } from '../src/models.js'
import { averagePrecision } from '../src/train.js'

const rows = Array.from({ length: 200 }, (_, i) => ({
  taux_recent: (i % 10) / 10, taux_global: (i % 10) / 10, absences_consecutives: 0,
  creneau_matin: 0, creneau_soir: 0, absent: i % 10 < 4 ? 1 : 0,
}))

test('même graine = même modèle', () =>
  assert.deepEqual(train(rows, { hidden: 8, seed: 3, epochs: 3 }), train(rows, { hidden: 8, seed: 3, epochs: 3 })))
test('le risque baisse quand la présence augmente', () => {
  const m = train(rows, { seed: 1 })
  assert.ok(predict(m, rows[0]) > predict(m, rows[9]))
})
test('précision moyenne', () => assert.equal(averagePrecision([1, 1, 0], [0.9, 0.8, 0.1]), 1))