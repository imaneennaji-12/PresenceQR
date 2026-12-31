import pool from '../../../config/database.js'

// Une ligne par étudiant attendu et par séance terminée.
// Attendu = étudiant actif du groupe, ou étudiant ayant pointé (même s'il a changé de groupe).
const SQL = `
  SELECT s.id_session AS seance, to_char(s.date_heure_debut, 'YYYY-MM-DD HH24:MI') AS debut, m.nom_module AS module,
    g.nom_groupe AS groupe, e.nom AS enseignant, u.nom AS etudiant, u.email,
    COALESCE(p.statut, 'absent') AS statut, to_char(p.date_heure_pointage, 'HH24:MI:SS') AS heure
  FROM seances s
  JOIN modules m ON m.id_module = s.id_module
  JOIN groupes g ON g.id_groupe = s.id_groupe
  JOIN utilisateurs e ON e.id_utilisateur = s.id_enseignant
  JOIN utilisateurs u ON (u.id_groupe = s.id_groupe AND u.role = 'etudiant' AND u.est_actif)
    OR u.id_utilisateur IN (SELECT id_etudiant FROM presences WHERE id_session = s.id_session)
  LEFT JOIN presences p ON p.id_session = s.id_session AND p.id_etudiant = u.id_utilisateur
  WHERE s.statut = 'cloturee'
    OR (s.statut = 'ouverte' AND s.date_heure_fin + make_interval(mins => s.delai_grace_minutes) < NOW())
  ORDER BY s.date_heure_debut DESC, u.nom`

export async function rapports(req, res, next) {
  try {
    res.json((await pool.query(SQL)).rows)
  } catch (e) { next(e) }
}
