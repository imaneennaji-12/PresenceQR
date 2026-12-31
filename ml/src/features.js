// Calcul des descripteurs : module UNIQUE, utilisé à l'entraînement et par le serveur.
export const FEATURES = ['taux_recent', 'taux_global', 'absences_consecutives', 'creneau_matin', 'creneau_soir']
export const MIN_HISTORY = 3
export const WINDOW = 5

/** history : [true|false] (présent ou non), du plus ancien au plus récent, AVANT la séance visée. */
export function computeFeatures(history, dateHeureDebut) {
  const heureDebut = dateHeureDebut.slice(11, 16) // format AAAA-MM-JJTHH:MM, heure locale
  if (history.length < MIN_HISTORY) return null // « historique insuffisant »
  const rate = (h) => h.filter(Boolean).length / h.length
  let streak = 0
  for (let i = history.length - 1; i >= 0 && !history[i]; i--) streak++
  return {
    taux_recent: rate(history.slice(-WINDOW)),
    taux_global: rate(history),
    absences_consecutives: streak,
    creneau_matin: heureDebut < '10:00' ? 1 : 0,
    creneau_soir: heureDebut >= '16:00' ? 1 : 0,
  }
}

/** Calcul à partir des entités de l'équipe (Session, Presence), pour la session « cible ». */
export function featuresFromEntities(sessions, presences, idEtudiant, cible) {
  const venues = new Set(presences.filter((p) => p.id_etudiant === idEtudiant).map((p) => p.id_session))
  const history = sessions
    .filter((s) => s.id_groupe === cible.id_groupe && String(s.statut).toLowerCase() === 'cloturee' && s.date_heure_debut < cible.date_heure_debut)
    .sort((a, b) => a.date_heure_debut.localeCompare(b.date_heure_debut))
    .map((s) => venues.has(s.id_session)) // PRESENT et RETARD comptent comme présent
  return computeFeatures(history, cible.date_heure_debut)
}
