import pool from '../../../config/database.js'

const TAUX = `
  SELECT s.id_session, s.date_heure_debut AS debut,
    (SELECT COUNT(*) FROM presences p WHERE p.id_session = s.id_session) AS presents,
    (SELECT COUNT(*) FROM utilisateurs u
      WHERE u.id_groupe = s.id_groupe AND u.role = 'etudiant' AND u.est_actif) AS effectif
  FROM seances s WHERE s.statut <> 'brouillon'`

export async function tableauDeBord(req, res, next) {
  try {
    const [roles, totaux, global, evolution, seances] = await Promise.all([
      pool.query('SELECT role, COUNT(*)::int AS n FROM utilisateurs WHERE est_actif GROUP BY role'),
      pool.query(`SELECT (SELECT COUNT(*)::int FROM modules WHERE est_actif) AS modules,
                         (SELECT COUNT(*)::int FROM groupes WHERE est_actif) AS groupes`),
      pool.query(`SELECT ROUND(100.0 * SUM(presents) / NULLIF(SUM(effectif), 0))::int AS taux FROM (${TAUX}) t`),
      pool.query(`SELECT to_char(debut, 'DD/MM') AS jour,
          ROUND(100.0 * SUM(presents) / NULLIF(SUM(effectif), 0))::int AS taux
        FROM (${TAUX}) t WHERE debut > NOW() - INTERVAL '28 days' AND debut <= NOW()
        GROUP BY jour, debut::date ORDER BY debut::date`),
      pool.query(`SELECT s.id_session AS id, m.nom_module AS intitule, s.statut, to_char(s.date_heure_debut, 'DD/MM · HH24:MI') AS quand
        FROM seances s JOIN modules m ON m.id_module = s.id_module ORDER BY s.date_heure_debut DESC LIMIT 4`),
    ])
    res.json({
      nom: req.user.nom,
      roles: Object.fromEntries(roles.rows.map((r) => [r.role, r.n])),
      ...totaux.rows[0],
      taux: global.rows[0].taux,
      evolution: evolution.rows,
      seances: seances.rows,
    })
  } catch (e) { next(e) }
}
