import { test } from 'node:test'
import assert from 'node:assert/strict'
import { predictSession, loadModel } from '../src/predict.js'

const session = (id_session) =>
  ({ id_session, id_groupe: 1, statut: 'CLOTUREE', date_heure_debut: `2026-10-0${id_session}T10:30` })
const sessions = [1, 2, 3].map(session)
const presences = sessions.map((s) => ({ id_session: s.id_session, id_etudiant: 1 }))
const entree = { sessions, presences, etudiants: [1, 2], cible: session(4) }

test('modèle indisponible', () => {
  assert.equal(loadModel('absent.json'), null)
  assert.deepEqual(predictSession({ ...entree, model: null }), { disponible: false, etudiants: [] })
})
test("l'absent habituel est plus à risque que l'assidu", () => {
  const [assidu, absent] = predictSession(entree).etudiants
  assert.ok(absent.risque > assidu.risque)
})
test('historique insuffisant', () => {
  const r = predictSession({ ...entree, sessions: sessions.slice(0, 2) })
  assert.equal(r.etudiants[0].risque, null)
})