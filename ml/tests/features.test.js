import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeFeatures, featuresFromEntities } from '../src/features.js'
import { assignSplits } from '../src/generate.js'

test('historique insuffisant', () => assert.equal(computeFeatures([true, true], '2026-10-01T08:30'), null))
test('taux récent et global', () => {
  const f = computeFeatures([false, false, true, true, true, true, false], '2026-10-01T10:30')
  assert.equal(f.taux_recent, 0.8)
  assert.equal(f.taux_global, 4 / 7)
})
test('absences consécutives', () =>
  assert.equal(computeFeatures([true, false, false], '2026-10-01T10:30').absences_consecutives, 2))
test('créneaux', () => {
  assert.equal(computeFeatures([true, true, true], '2026-10-01T08:30').creneau_matin, 1)
  assert.equal(computeFeatures([true, true, true], '2026-10-01T16:30').creneau_soir, 1)
})
test('découpage reproductible et complet', () => {
  assert.deepEqual(assignSplits(100, 7), assignSplits(100, 7))
  assert.equal(assignSplits(100, 7).size, 100)
})

test('entités : autre groupe et sessions futures ignorés, retard = présent', () => {
  const s = (id_session, jour, id_groupe = 1) =>
    ({ id_session, id_groupe, statut: 'CLOTUREE', date_heure_debut: `2026-10-0${jour}T10:30` })
  const sessions = [s(1, 1), s(2, 2), s(3, 3), s(4, 3, 2), s(5, 5)]
  const presences = [{ id_session: 1, id_etudiant: 9, statut: 'RETARD' }, { id_session: 5, id_etudiant: 9, statut: 'PRESENT' }]
  const f = featuresFromEntities(sessions, presences, 9, s(6, 4))
  assert.equal(f.taux_global, 1 / 3)
  assert.equal(f.absences_consecutives, 2)
})
