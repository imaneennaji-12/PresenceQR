import pool from '../../../config/database.js'

export async function assiduite(req, res, next) {
  if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ message: 'Identifiant invalide' })
  try {
    // séances terminées : celles du groupe de l'étudiant, ou celles où il a pointé
    const { rows } = await pool.query(`
      SELECT s.id_session AS id, to_char(s.date_heure_debut, 'YYYY-MM-DD') AS jour,
        to_char(s.date_heure_debut, 'HH24:MI') AS heure, m.nom_module AS module,
        COALESCE(p.statut, 'absent') AS statut
      FROM utilisateurs u
      JOIN seances s ON s.id_groupe = u.id_groupe
        OR s.id_session IN (SELECT id_session FROM presences WHERE id_etudiant = u.id_utilisateur)
      JOIN modules m ON m.id_module = s.id_module
      LEFT JOIN presences p ON p.id_session = s.id_session AND p.id_etudiant = u.id_utilisateur
      WHERE u.id_utilisateur = $1 AND u.role = 'etudiant'
        AND (s.statut = 'cloturee'
          OR (s.statut = 'ouverte' AND s.date_heure_fin + make_interval(mins => s.delai_grace_minutes) < NOW()))
      ORDER BY s.date_heure_debut`, [req.params.id])
    res.json(rows)
  } catch (e) { next(e) }
}
