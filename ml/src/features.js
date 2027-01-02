// Calcul des descripteurs : module UNIQUE, utilisé à l'entraînement et par le serveur.
export const FEATURES = [
  "taux_recent",
  "taux_global",
  "absences_consecutives",
  "creneau_matin",
  "creneau_soir",
];
export const MIN_HISTORY = 3;
export const WINDOW = 5;

// PostgreSQL renvoie des objets Date : on les met au format AAAA-MM-JJTHH:MM (heure locale)
function texteDate(d) {
  if (!(d instanceof Date)) return d;
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

/** history : [true|false] (présent ou non), du plus ancien au plus récent, AVANT la séance visée. */
export function computeFeatures(history, dateHeureDebut) {
  dateHeureDebut = texteDate(dateHeureDebut);
  const heureDebut = dateHeureDebut.slice(11, 16); // format AAAA-MM-JJTHH:MM, heure locale
  if (history.length < MIN_HISTORY) return null; // « historique insuffisant »
  const rate = (h) => h.filter(Boolean).length / h.length;
  let streak = 0;
  for (let i = history.length - 1; i >= 0 && !history[i]; i--) streak++;
  return {
    taux_recent: rate(history.slice(-WINDOW)),
    taux_global: rate(history),
    absences_consecutives: streak,
    creneau_matin: heureDebut < "10:00" ? 1 : 0,
    creneau_soir: heureDebut >= "16:00" ? 1 : 0,
  };
}

/** Calcul à partir des entités de l'équipe (Session, Presence), pour la session « cible ». */
export function featuresFromEntities(sessions, presences, idEtudiant, cible) {
  const venues = new Set(
    presences
      .filter((p) => p.id_etudiant === idEtudiant)
      .map((p) => p.id_session),
  );
  const history = sessions
    .filter(
      (s) =>
        s.id_groupe === cible.id_groupe &&
        String(s.statut).toUpperCase() === "CLOTUREE" &&
        texteDate(s.date_heure_debut) < texteDate(cible.date_heure_debut),
    )
    .sort((a, b) =>
      texteDate(a.date_heure_debut).localeCompare(
        texteDate(b.date_heure_debut),
      ),
    )
    .map((s) => venues.has(s.id_session)); // PRESENT et RETARD comptent comme présent
  return computeFeatures(history, cible.date_heure_debut);
}
