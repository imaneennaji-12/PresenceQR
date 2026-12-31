import { writeFileSync, mkdirSync } from 'node:fs'
import { loadCsv, score } from './baseline.js'
import { train, predict } from './models.js'
import { evaluate } from './metrics.js'

/** Aire sous la courbe précision-rappel (précision moyenne). */
export function averagePrecision(y, p) {
  const order = p.map((v, i) => [v, y[i]]).sort((a, b) => b[0] - a[0])
  let vp = 0, sum = 0
  order.forEach(([, label], i) => { if (label) sum += ++vp / (i + 1) })
  return vp ? sum / vp : 0
}

if (process.argv[1]?.endsWith('train.js')) {
  const data = loadCsv('data/dataset_A.csv')
  const training = data.filter((r) => r.split === 'train')
  const validation = data.filter((r) => r.split === 'validation')
  const y = validation.map((r) => r.absent)
  mkdirSync('model', { recursive: true })

  const table = { reference: score(validation, 0.7) }
  for (const [name, hidden] of [['logistique', 0], ['reseau8', 8]]) {
    const model = train(training, { hidden, seed: 1 })
    const p = validation.map((r) => predict(model, r))
    let best = null
    for (let t = 0.05; t < 0.96; t += 0.05) {
      const m = evaluate(y, p.map((v) => v >= t))
      if (!best || m.f1 > best.f1) best = { ...m, seuil: Number(t.toFixed(2)) }
    }
    model.seuil = best.seuil
    writeFileSync(`model/${name}.json`, JSON.stringify(model))
    table[name] = {
      ...best,
      pr_auc: averagePrecision(y, p),
      brier: p.reduce((s, v, i) => s + (v - y[i]) ** 2, 0) / y.length,
    }
  }
  const cols = ['seuil', 'precision', 'rappel', 'f1', 'pr_auc', 'brier']
  console.table(Object.fromEntries(Object.entries(table).map(([k, m]) =>
    [k, Object.fromEntries(cols.filter((c) => m[c] !== undefined).map((c) => [c, Number(m[c].toFixed(3))]))])))
}