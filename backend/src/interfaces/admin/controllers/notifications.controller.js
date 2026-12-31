import pool from '../../../config/database.js'

const FIN = 's.date_heure_fin + make_interval(mins => s.delai_grace_minutes)'

export async function notifications(req, res, next) {
  try {
    // séances en cours, et séances terminées depuis moins de 24 h (récapitulatif)
    const { rows } = await pool.query(`SELECT s.id_session AS id, m.nom_module AS module, g.nom_groupe AS groupe,
        (s.statut = 'ouverte' AND ${FIN} >= NOW()) AS en_cours,
        (SELECT COUNT(*)::int FROM presences p WHERE p.id_session = s.id_session) AS presents
      FROM seances s JOIN modules m ON m.id_module = s.id_module JOIN groupes g ON g.id_groupe = s.id_groupe
      WHERE (s.statut = 'ouverte' AND ${FIN} >= NOW())
        OR (s.statut <> 'brouillon' AND s.date_heure_fin BETWEEN NOW() - INTERVAL '1 day' AND NOW())
      ORDER BY s.date_heure_debut DESC`)
    res.json(rows)
  } catch (e) { next(e) }
}
