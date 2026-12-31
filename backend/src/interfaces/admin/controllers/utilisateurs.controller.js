import bcrypt from 'bcryptjs'
import pool from '../../../config/database.js'
import { audit, creer, motDePasseTemporaire, refus, verifier } from '../services/utilisateurs.js'

const h = (fn) => (req, res, next) => fn(req, res).catch((e) =>
  e.status ? res.status(e.status).json({ message: e.message }) : next(e))

export const lister = h(async (req, res) => {
  const [u, g] = await Promise.all([
    pool.query(`SELECT u.id_utilisateur AS id, u.nom, u.email, u.role, u.est_actif AS actif, g.nom_groupe AS groupe
      FROM utilisateurs u LEFT JOIN groupes g ON g.id_groupe = u.id_groupe ORDER BY u.nom`),
    pool.query('SELECT nom_groupe AS nom FROM groupes WHERE est_actif ORDER BY nom_groupe'),
  ])
  res.json({ moi: req.user.id_utilisateur, utilisateurs: u.rows, groupes: g.rows.map((x) => x.nom) })
})

export const ajouter = h(async (req, res) => res.status(201).json(await creer(req.body, req.user.id_utilisateur)))

async function trouver(req) {
  if (!/^\d+$/.test(req.params.id)) throw refus('Identifiant invalide')
  if (req.params.id === String(req.user.id_utilisateur)) throw refus('Action impossible sur votre propre compte')
  const { rows } = await pool.query(
    `SELECT u.id_utilisateur AS id, u.nom, u.email, u.role, u.est_actif AS actif, g.nom_groupe AS groupe
     FROM utilisateurs u LEFT JOIN groupes g ON g.id_groupe = u.id_groupe WHERE u.id_utilisateur = $1`,
    [req.params.id])
  if (!rows[0]) throw refus('Utilisateur introuvable')
  return rows[0]
}

export const modifier = h(async (req, res) => {
  const avant = await trouver(req)
  const actif = typeof req.body.actif === 'boolean' ? req.body.actif : avant.actif
  const u = await verifier({ ...avant, ...req.body })
  await pool.query('UPDATE utilisateurs SET nom=$1, email=$2, role=$3, id_groupe=$4, est_actif=$5 WHERE id_utilisateur=$6',
    [u.nom, u.email, u.role, u.groupeId, actif, avant.id]).catch((e) => {
    throw e.code === '23505' ? refus('E-mail déjà utilisé') : e
  })
  await audit(req.user.id_utilisateur, 'modification_compte', avant.id,
    { role: avant.role, actif: avant.actif }, { role: u.role, actif })
  res.json({})
})

export const reinitialiser = h(async (req, res) => {
  const u = await trouver(req)
  const motDePasse = motDePasseTemporaire()
  await pool.query('UPDATE utilisateurs SET mot_de_passe_hash=$1, doit_changer_mot_de_passe=TRUE WHERE id_utilisateur=$2',
    [await bcrypt.hash(motDePasse, 12), u.id])
  await pool.query("DELETE FROM session WHERE sess->>'userId' = $1", [String(u.id)])
  await audit(req.user.id_utilisateur, 'reinitialisation', u.id, null, null)
  res.json({ email: u.email, motDePasse })
})

export const importer = h(async (req, res) => {
  if (typeof req.body !== 'string') throw refus('Fichier CSV attendu')
  const [entete = '', ...lignes] = req.body.replace(/^\uFEFF/, '').split(/\r?\n/)
  const sep = entete.includes(';') ? ';' : ','
  const colonnes = entete.toLowerCase().replaceAll('ô', 'o').split(sep).map((x) => x.trim())
  if (!['nom', 'email', 'role'].every((c) => colonnes.includes(c))) {
    throw refus('Colonnes attendues : nom, email, role, groupe')
  }
  const crees = []
  const rejets = []
  for (const [k, ligne] of lignes.entries()) {
    if (!ligne.trim()) continue
    const valeurs = ligne.split(sep).map((x) => x.trim())
    const { nom, email, role, groupe } = Object.fromEntries(colonnes.map((c, n) => [c, valeurs[n]]))
    try {
      crees.push(await creer({ nom, email, groupe, role }, req.user.id_utilisateur))
    } catch (e) {
      if (!e.status) throw e
      rejets.push({ ligne: k + 2, motif: e.message })
    }
  }
  res.json({ crees, rejets })
})
