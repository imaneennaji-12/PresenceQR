// Évaluation finale. Choix figés sur la validation : régression logistique, référence à 0,7.
import { readFileSync, writeFileSync } from 'node:fs'
import { loadCsv, score } from './baseline.js'
import { train, predict } from './models.js'
import { evaluate } from './metrics.js'
import { averagePrecision } from './train.js'
import { assignSplits } from './generate.js'
import { FEATURES } from './features.js'

const model = JSON.parse(readFileSync('model/logistique.json', 'utf8'))
const dataA = loadCsv('data/dataset_A.csv')
const testA = dataA.filter((r) => r.split === 'test')
const testB = loadCsv('data/dataset_B.csv')
const round = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Number(v.toFixed(3))]))

function measure(m, rows) {
  const y = rows.map((r) => r.absent)
  const p = rows.map((r) => predict(m, r))
  return { ...evaluate(y, p.map((v) => v >= m.seuil)), pr_auc: averagePrecision(y, p) }
}

const resultats = {
  'A test, reference': round(score(testA, 0.7)),
  'A test, logistique': round(measure(model, testA)),
  'B, reference': round(score(testB, 0.7)),
  'B, logistique': round(measure(model, testB)),
}
console.table(resultats)

// Cinq erreurs les plus sûres d'elles (P1-I05).
const erreurs = testA
  .map((r) => ({ r, p: predict(model, r) }))
  .filter(({ r, p }) => (p >= model.seuil) !== Boolean(r.absent))
  .sort((a, b) => Math.abs(b.p - b.r.absent) - Math.abs(a.p - a.r.absent))
  .slice(0, 5)
  .map(({ r, p }) => ({
    id_etudiant: r.id_etudiant, id_session: r.id_session,
    ...round(Object.fromEntries(FEATURES.map((f) => [f, r[f]]))), absent: r.absent, risque: Number(p.toFixed(3)),
  }))
console.table(erreurs)

// Tableau des seuils pour l'enseignant (P1-I15).
const seuils = [0.15, 0.25, 0.35, 0.5].map((seuil) => {
  const m = evaluate(testA.map((r) => r.absent), testA.map((r) => predict(model, r) >= seuil))
  return { seuil, absences_reperees: m.vp, absences_manquees: m.fn, fausses_alertes: m.fp }
})
console.table(seuils)

// Variabilité sur cinq découpages (P1-I20), même procédure à chaque fois.
const students = new Set(dataA.map((r) => r.id_etudiant)).size
const runs = [11, 22, 33, 44, 55].map((seed) => {
  const splits = assignSplits(students, seed)
  const part = (name) => dataA.filter((r) => splits.get(r.id_etudiant) === name)
  const m = train(part('train'), { seed })
  const validation = part('validation')
  let best = { f1: -1 }
  for (let k = 1; k <= 19; k++) {
    const { f1 } = measure({ ...m, seuil: k / 20 }, validation)
    if (f1 > best.f1) best = { f1, seuil: k / 20 }
  }
  return measure({ ...m, seuil: best.seuil }, part('test'))
})
const variabilite = {}
for (const k of ['precision', 'rappel', 'f1', 'pr_auc']) {
  const mean = runs.reduce((s, r) => s + r[k], 0) / runs.length
  const std = Math.sqrt(runs.reduce((s, r) => s + (r[k] - mean) ** 2, 0) / (runs.length - 1))
  variabilite[k] = round({ moyenne: mean, ecart_type: std })
}
console.table(variabilite)

writeFileSync('model/evaluation.json', JSON.stringify({ resultats, erreurs, seuils, variabilite }, null, 2))