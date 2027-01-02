import pool from '../../../config/database.js'

// Lecture seule : aucune route ne modifie ni ne supprime le journal.
export async function journal(req, res, next) {
  const page = /^\d{1,6}$/.test(req.query.page ?? '') ? Number(req.query.page) : 0
  try {
    const { rows } = await pool.query(
      `SELECT j.id_audit AS id, j.date_creation AS date, u.nom AS auteur, j.action,
         j.table_concernee AS donnee, j.enregistrement_id AS element,
         j.ancienne_valeur AS avant, j.nouvelle_valeur AS apres
       FROM journal_audit j LEFT JOIN utilisateurs u ON u.id_utilisateur = j.id_auteur
       ORDER BY j.id_audit DESC LIMIT 51 OFFSET $1`, [page * 50])
    // noms affichés à la place des numéros
    const noms = async (sql) => Object.fromEntries((await pool.query(sql)).rows.map((r) => [r.id, r.nom]))
    res.json({
      entrees: rows.slice(0, 50),
      suite: rows.length > 50,
      noms: {
        utilisateurs: await noms('SELECT id_utilisateur AS id, nom FROM utilisateurs'),
        groupes: await noms('SELECT id_groupe AS id, nom_groupe AS nom FROM groupes'),
        modules: await noms('SELECT id_module AS id, nom_module AS nom FROM modules'),
      },
    })
  } catch (e) { next(e) }
}
