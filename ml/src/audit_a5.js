// Audit A5 : démonstrations sur la validation (le jeu de test reste intact).
import { loadCsv } from './baseline.js'
import { train, predict } from './models.js'
import { evaluate } from './metrics.js'

const data = loadCsv('data/dataset_A.csv')
const training = data.filter((r) => r.split === 'train')
const validation = data.filter((r) => r.split === 'validation')
const model = train(training, { hidden: 8, seed: 1, epochs: 300 })

const mesure = (rows, predire) => {
  const m = evaluate(rows.map((r) => r.absent), rows.map(predire))
  return { exactitude: m.exactitude.toFixed(3), rappel: m.rappel.toFixed(3), f1: m.f1.toFixed(3) }
}
const reseau = (r) => predict(model, r) >= 0.5

console.table({
  'réseau, mesuré sur ses données d’apprentissage': mesure(training, reseau),
  'réseau, mesuré sur la validation': mesure(validation, reseau),
  'toujours « présent », validation': mesure(validation, () => false),
})