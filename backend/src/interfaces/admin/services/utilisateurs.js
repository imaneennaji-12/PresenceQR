import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import pool from '../../../config/database.js'

const ROLES = ['etudiant', 'enseignant', 'administrateur']
export const refus = (message) => Object.assign(new Error(message), { status: 400 })
export const motDePasseTemporaire = () => randomBytes(9).toString('base64url')
export const audit = (auteur, action, id, avant, apres) => pool.query(
  `INSERT INTO journal_audit (id_auteur, action, table_concernee, enregistrement_id, ancienne_valeur, nouvelle_valeur)
   VALUES ($1, $2, 'utilisateurs', $3, $4, $5)`, [auteur, action, String(id), avant, apres])

export async function verifier({ nom, email, role, groupe }) {
  nom = String(nom ?? '').trim()
  email = String(email ?? '').trim().toLowerCase()
  role = String(role || 'etudiant').trim().toLowerCase()
  if (!nom || nom.length > 120) throw refus('Nom manquant ou trop long')
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 180) throw refus('E-mail invalide')
  if (!ROLES.includes(role)) throw refus('Rôle inconnu')
  let groupeId = null
  if (role === 'etudiant') {
    const g = await pool.query('SELECT id_groupe AS id FROM groupes WHERE (nom_groupe = $1 OR code_groupe = $1) AND est_actif', [String(groupe ?? '').trim()])
    if (!g.rows[0]) throw refus('Groupe manquant ou inexistant')
    groupeId = g.rows[0].id
  }
  return { nom, email, role, groupeId }
}

export async function creer(donnees, auteur) {
  const u = await verifier(donnees)
  const motDePasse = motDePasseTemporaire()
  try {
    const { rows } = await pool.query(
      'INSERT INTO utilisateurs (nom, email, mot_de_passe_hash, role, id_groupe, doit_changer_mot_de_passe) VALUES ($1,$2,$3,$4,$5,TRUE) RETURNING id_utilisateur AS id',
      [u.nom, u.email, await bcrypt.hash(motDePasse, 12), u.role, u.groupeId])
    await audit(auteur, 'creation_compte', rows[0].id, null, { role: u.role })
  } catch (e) {
    if (e.code === '23505') throw refus('E-mail déjà utilisé')
    throw e
  }
  return { email: u.email, motDePasse }
}
