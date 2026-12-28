import bcrypt from 'bcryptjs'
import readline from 'node:readline/promises'
import pool from '../src/config/database.js'

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const nom = (await rl.question('Nom : ')).trim()
const email = (await rl.question('E-mail : ')).trim().toLowerCase()
const mdp = await rl.question('Mot de passe initial (8 minimum) : ')
const role = (await rl.question('Rôle (administrateur / enseignant / etudiant) : ')).trim()
const groupe = role === 'etudiant' ? (await rl.question('Groupe (ex. GI2-G1) : ')).trim() : ''
rl.close()

try {
  if (!nom || !email || mdp.length < 8) throw new Error('Nom, e-mail ou mot de passe invalide')
  let groupeId = null
  if (groupe) {
    const g = await pool.query(
      'INSERT INTO groupes (nom_groupe) VALUES ($1) ON CONFLICT (nom_groupe) DO UPDATE SET nom_groupe = EXCLUDED.nom_groupe RETURNING id_groupe',
      [groupe])
    groupeId = g.rows[0].id_groupe
  }
  await pool.query(
    'INSERT INTO utilisateurs (nom, email, mot_de_passe_hash, role, id_groupe, doit_changer_mot_de_passe) VALUES ($1,$2,$3,$4,$5,TRUE)',
    [nom, email, await bcrypt.hash(mdp, 12), role, groupeId])
  console.log('Compte créé.')
} catch (e) {
  console.error('Erreur :', e.message)
}
await pool.end()
