import { createRng } from './random.js'
import { FEATURES } from './features.js'

const sigmoid = (z) => 1 / (1 + Math.exp(-z))
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)

// Moyenne et écart type calculés sur l'apprentissage seulement.
export function fitScaler(rows) {
  const mean = FEATURES.map((f) => rows.reduce((s, r) => s + r[f], 0) / rows.length)
  const std = FEATURES.map((f, i) => Math.sqrt(rows.reduce((s, r) => s + (r[f] - mean[i]) ** 2, 0) / rows.length) || 1)
  return { mean, std }
}
const scale = (row, { mean, std }) => FEATURES.map((f, i) => (row[f] - mean[i]) / std[i])

function forward(model, x) {
  const h = model.hidden ? model.hidden.map((n) => Math.tanh(dot(n.w, x) + n.b)) : x
  return { h, p: sigmoid(dot(model.out.w, h) + model.out.b) }
}
export const predict = (model, row) => forward(model, scale(row, model.scaler)).p

/** hidden = 0 : régression logistique ; hidden = 8 : réseau à une couche cachée. */
export function train(rows, { hidden = 0, seed = 1, epochs = 40, lr = 0.05, batch = 32 } = {}) {
  const rng = createRng(seed)
  const init = () => rng.normal() * 0.3
  const model = {
    scaler: fitScaler(rows),
    hidden: hidden ? Array.from({ length: hidden }, () => ({ w: FEATURES.map(init), b: 0 })) : null,
    out: { w: Array.from({ length: hidden || FEATURES.length }, init), b: 0 },
  }
  const data = rows.map((r) => ({ x: scale(r, model.scaler), y: r.absent }))
  for (let epoch = 0; epoch < epochs; epoch++) {
    for (let i = data.length - 1; i > 0; i--) {
      const j = rng.int(0, i)
      ;[data[i], data[j]] = [data[j], data[i]]
    }
    const step = lr / (1 + 0.1 * epoch)
    for (let start = 0; start < data.length; start += batch) {
      const part = data.slice(start, start + batch)
      const gOut = { w: model.out.w.map(() => 0), b: 0 }
      const gHid = model.hidden?.map(() => ({ w: FEATURES.map(() => 0), b: 0 }))
      for (const { x, y } of part) {
        const { h, p } = forward(model, x)
        const error = p - y // gradient de l'entropie croisée
        h.forEach((v, k) => (gOut.w[k] += error * v))
        gOut.b += error
        model.hidden?.forEach((_, k) => {
          const d = error * model.out.w[k] * (1 - h[k] ** 2)
          x.forEach((v, i) => (gHid[k].w[i] += d * v))
          gHid[k].b += d
        })
      }
      const update = (n, g) => {
        n.w = n.w.map((w, i) => w - (step * g.w[i]) / part.length)
        n.b -= (step * g.b) / part.length
      }
      update(model.out, gOut)
      model.hidden?.forEach((n, k) => update(n, gHid[k]))
    }
  }
  return model
}