// Module à appeler par le backend. Le contrôle « enseignant propriétaire » reste côté backend.
import { readFileSync } from 'node:fs'
import { predict } from './models.js'
import { featuresFromEntities, FEATURES } from './features.js'

const DEFAULT_PATH = new URL('../model/logistique.json', import.meta.url)
const RAISONS = {
  taux_recent: 'présence récente faible',
  taux_global: 'présence faible depuis le début',
  absences_consecutives: 'plusieurs absences consécutives',
  creneau_matin: 'séance tôt le matin',
  creneau_soir: 'séance en fin de journée',
}

export function loadModel(path = DEFAULT_PATH) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return null // l'application reste utilisable (P1-I07)
  }
}

/** Facteur qui augmente le plus le risque (régression logistique uniquement, P1-I16). */
function explain(model, f) {
  const [apport, nom] = FEATURES
    .map((k, i) => [model.out.w[i] * ((f[k] - model.scaler.mean[i]) / model.scaler.std[i]), k])
    .sort((a, b) => b[0] - a[0])[0]
  return apport > 0 ? `Facteur principal : ${RAISONS[nom]}.` : 'Aucun facteur de risque marqué.'
}

export function predictSession({ sessions, presences, etudiants, cible, seuil, model = loadModel() }) {
  if (!model) return { disponible: false, etudiants: [] }
  const limite = seuil ?? model.seuil
  return {
    disponible: true,
    seuil: limite,
    etudiants: etudiants.map((id_etudiant) => {
      const f = featuresFromEntities(sessions, presences, id_etudiant, cible)
      if (!f) return { id_etudiant, risque: null, a_surveiller: false, explication: 'Historique insuffisant.' }
      const risque = predict(model, f)
      return { id_etudiant, risque, a_surveiller: risque >= limite, explication: explain(model, f) }
    }),
  }
}