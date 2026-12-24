import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeFeatures } from '../src/features.js'
import { assignSplits } from '../src/generate.js'

test('historique insuffisant', () => assert.equal(computeFeatures([true, true], '08:30'), null))
test('taux récent et global', () => {
  const f = computeFeatures([false, false, true, true, true, true, false], '10:30')
  assert.equal(f.taux_recent, 0.8)
  assert.equal(f.taux_global, 4 / 7)
})
test('absences consécutives', () =>
  assert.equal(computeFeatures([true, false, false], '10:30').absences_consecutives, 2))
test('créneaux', () => {
  assert.equal(computeFeatures([true, true, true], '08:30').creneau_matin, 1)
  assert.equal(computeFeatures([true, true, true], '16:30').creneau_soir, 1)
})
test('découpage reproductible et complet', () => {
  assert.deepEqual(assignSplits(100, 7), assignSplits(100, 7))
  assert.equal(assignSplits(100, 7).size, 100)
})
