// Référence (P1-I04) : « à risque si taux_recent < seuil ». Seuil choisi sur la VALIDATION.
import { readFileSync } from 'node:fs'
import { evaluate } from './metrics.js'

export function loadCsv(path) {
  const [head, ...lines] = readFileSync(path, 'utf8').trim().split('\n')
  const cols = head.trim().split(',')
  return lines.map((l) =>
    Object.fromEntries(l.trim().split(',').map((v, i) => [cols[i], cols[i] === 'split' ? v : Number(v)])))
}

export const predictBaseline = (row, seuil) => row.taux_recent < seuil

export function score(rows, seuil) {
  return evaluate(rows.map((r) => r.absent), rows.map((r) => predictBaseline(r, seuil)))
}

if (process.argv[1]?.endsWith('baseline.js')) {
  const validation = loadCsv('data/dataset_A.csv').filter((r) => r.split === 'validation')
  const results = [0.3, 0.5, 0.7, 0.9].map((seuil) => ({ seuil, ...score(validation, seuil) }))
  console.table(results.map((r) => Object.fromEntries(
    Object.entries(r).map(([k, v]) => [k, Number(v.toFixed(3))]))))
  const best = results.reduce((a, b) => (b.f1 > a.f1 ? b : a))
  console.log('Seuil retenu (meilleur F1 sur la validation) :', best.seuil)
}