import { writeFileSync, mkdirSync } from 'node:fs'
import { createRng } from './random.js'
import { computeFeatures, FEATURES } from './features.js'

const SLOTS = ['08:30', '10:30', '14:30', '16:30']
const sigmoid = (z) => 1 / (1 + Math.exp(-z))

// Hypothèses A : tendance personnelle + créneau + vendredi + effet « série d'absences ».
const hypothesisA = {
  student: (rng) => ({ base: -1.9 + 0.9 * rng.normal() }),
  logit: ({ s, seance, streak }) =>
    s.base + (seance.heure_debut === '08:30' ? 0.6 : 0) + (seance.heure_debut === '16:30' ? 0.5 : 0) +
    (seance.jour === 5 ? 0.3 : 0) + 0.7 * Math.min(streak, 3),
}
// Hypothèses B : décrochage brutal en cours de semestre, fatigue progressive,
// effet du module, pas d'effet de série ni d'effet du matin.
const hypothesisB = {
  student: (rng) => ({
    base: -2.1 + 0.6 * rng.normal(),
    dropoutWeek: rng.next() < 0.18 ? rng.int(3, 10) : Infinity,
  }),
  logit: ({ s, seance }) =>
    s.base + (seance.semaine >= s.dropoutWeek ? 2.2 : 0) + 0.08 * seance.semaine +
    (seance.id_module === 2 ? 0.7 : 0) + (seance.jour === 1 ? 0.4 : 0),
}

export function generate({ seed, hypothesis, groups = 6, perGroup = 35, modules = 4, weeks = 12 }) {
  const rng = createRng(seed)
  const seances = [], presences = [], rows = []
  let idSeance = 0, idStudent = 0
  for (let g = 1; g <= groups; g++) {
    // Emploi du temps fixe du groupe : un jour et un créneau par module.
    const timetable = Array.from({ length: modules }, (_, m) =>
      ({ id_module: m + 1, jour: rng.int(1, 5), heure_debut: SLOTS[rng.int(0, 3)] }))
    timetable.sort((a, b) => a.jour - b.jour || a.heure_debut.localeCompare(b.heure_debut))
    const list = []
    for (let w = 0; w < weeks; w++)
      for (const t of timetable) {
        const date = new Date(Date.UTC(2026, 8, 7 + 7 * w + t.jour - 1)).toISOString().slice(0, 10)
        list.push({ id_seance: ++idSeance, id_groupe: g, ...t, semaine: w + 1, date })
      }
    seances.push(...list)
    for (let e = 0; e < perGroup; e++) {
      const s = hypothesis.student(rng)
      const id = ++idStudent
      const history = []
      let streak = 0
      for (const seance of list) {
        const present = rng.next() >= sigmoid(hypothesis.logit({ s, seance, streak }))
        const f = computeFeatures(history, seance.heure_debut)
        if (f) rows.push({ id_etudiant: id, id_seance: seance.id_seance, ...f, absent: present ? 0 : 1 })
        if (present) presences.push({ id_seance: seance.id_seance, id_etudiant: id })
        history.push(present)
        streak = present ? 0 : streak + 1
      }
    }
  }
  return { seances, presences, rows, studentCount: idStudent }
}

/** Découpage par étudiant (70/15/15) après mélange : aucun étudiant dans deux parties. */
export function assignSplits(studentCount, seed) {
  const rng = createRng(seed)
  const ids = Array.from({ length: studentCount }, (_, i) => i + 1)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = rng.int(0, i)
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  const a = Math.round(0.7 * studentCount), b = Math.round(0.85 * studentCount)
  return new Map(ids.map((id, i) => [id, i < a ? 'train' : i < b ? 'validation' : 'test']))
}

const csv = (rows, cols) => [cols.join(','), ...rows.map((r) => cols.map((c) => r[c]).join(','))].join('\n') + '\n'

function main() {
  mkdirSync('data', { recursive: true })
  const sets = { A: generate({ seed: 42, hypothesis: hypothesisA }), B: generate({ seed: 1337, hypothesis: hypothesisB }) }
  const splits = assignSplits(sets.A.studentCount, 7)
  sets.A.rows.forEach((r) => (r.split = splits.get(r.id_etudiant)))
  sets.B.rows.forEach((r) => (r.split = 'test_B'))
  const cols = ['id_etudiant', 'id_seance', ...FEATURES, 'absent', 'split']
  for (const [name, d] of Object.entries(sets)) {
    writeFileSync(`data/seances_${name}.csv`, csv(d.seances, ['id_seance', 'id_module', 'id_groupe', 'date', 'heure_debut']))
    writeFileSync(`data/presences_${name}.csv`, csv(d.presences, ['id_seance', 'id_etudiant']))
    writeFileSync(`data/dataset_${name}.csv`, csv(d.rows, cols))
    for (const split of new Set(d.rows.map((r) => r.split))) {
      const part = d.rows.filter((r) => r.split === split)
      const abs = part.filter((r) => r.absent).length
      console.log(name, split, part.length, 'lignes,', (100 * abs / part.length).toFixed(1) + ' % absents')
    }
  }
}
if (process.argv[1]?.endsWith('generate.js')) main()
