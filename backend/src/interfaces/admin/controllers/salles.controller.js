import pool from '../../../config/database.js'

const audit = (auteur, action, table, id, valeur) => pool.query(
  `INSERT INTO journal_audit (id_auteur, action, table_concernee, enregistrement_id, nouvelle_valeur)
   VALUES ($1, $2, $3, $4, $5)`,
  [auteur, action, table, id, valeur])

export async function listerSalles(req, res) {
  const { rows } = await pool.query(
    'SELECT id_salle AS id, nom_salle AS nom, est_active AS active FROM salles ORDER BY nom_salle')
  res.json(rows)
}

export async function ajouterSalle(req, res) {
  const nom = typeof req.body.nom === 'string' ? req.body.nom.trim() : ''
  if (!nom || nom.length > 50 || nom.includes('\u0000')) {
    return res.status(400).json({ message: 'Nom de salle invalide (1 à 50 caractères)' })
  }
  try {
    const { rows } = await pool.query('INSERT INTO salles (nom_salle) VALUES ($1) RETURNING id_salle AS id', [nom])
    await audit(req.user.id_utilisateur, 'AJOUT_SALLE', 'salles', rows[0].id, { nom })
    res.status(201).json(rows[0])
  } catch (e) {
    if (e.code !== '23505') throw e
    res.status(409).json({ message: 'Cette salle existe déjà' })
  }
}

export async function activerSalle(req, res) {
  if (typeof req.body.active !== 'boolean') return res.status(400).json({ message: 'Demande invalide' })
  const r = await pool.query('UPDATE salles SET est_active = $1 WHERE id_salle = $2', [req.body.active, req.params.id])
  if (!r.rowCount) return res.status(404).json({ message: 'Salle introuvable' })
  await audit(req.user.id_utilisateur, 'MODIFICATION_SALLE', 'salles', req.params.id, { active: req.body.active })
  res.json({})
}

export async function listerSignalements(req, res) {
  const { rows } = await pool.query(
    `SELECT g.id_signalement AS id, s.nom_salle AS salle, u.nom AS auteur, u.role,
            g.description, g.statut, g.date_creation AS date
     FROM signalements g
     JOIN salles s ON s.id_salle = g.id_salle
     JOIN utilisateurs u ON u.id_utilisateur = g.id_auteur
     ORDER BY (g.statut = 'ouvert') DESC, g.date_creation DESC LIMIT 200`)
  res.json(rows)
}

export async function resoudreSignalement(req, res) {
  const r = await pool.query(
    `UPDATE signalements SET statut = 'resolu', id_resolveur = $1, date_resolution = NOW()
     WHERE id_signalement = $2 AND statut = 'ouvert'`,
    [req.user.id_utilisateur, req.params.id])
  if (!r.rowCount) return res.status(409).json({ message: 'Signalement introuvable ou déjà résolu' })
  await audit(req.user.id_utilisateur, 'SIGNALEMENT_RESOLU', 'signalements', req.params.id, { statut: 'resolu' })
  res.json({})
}
