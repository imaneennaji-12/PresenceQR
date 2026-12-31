import bcrypt from 'bcryptjs'
import pool from '../../../config/database.js'

export const profil = (req, res) =>
  res.json({ id: req.user.id_utilisateur, nom: req.user.nom, email: req.user.email, role: req.user.role })

// seuls le nom et l'e-mail sont modifiables, jamais le rôle
export async function modifierProfil(req, res, next) {
  const nom = String(req.body.nom ?? '').trim()
  const email = String(req.body.email ?? '').trim().toLowerCase()
  if (!nom || nom.length > 120 || !/^\S+@\S+\.\S+$/.test(email) || email.length > 180) {
    return res.status(400).json({ message: 'Nom ou e-mail invalide.' })
  }
  try {
    // changer l'e-mail (l'identifiant de connexion) demande le mot de passe
    if (email !== req.user.email.toLowerCase()) {
      const { rows } = await pool.query('SELECT mot_de_passe_hash FROM utilisateurs WHERE id_utilisateur = $1', [req.user.id_utilisateur])
      if (!(await bcrypt.compare(String(req.body.motDePasse ?? ''), rows[0].mot_de_passe_hash))) {
        return res.status(400).json({ message: 'Mot de passe incorrect.' })
      }
    }
    await pool.query('UPDATE utilisateurs SET nom = $1, email = $2 WHERE id_utilisateur = $3', [nom, email, req.user.id_utilisateur])
    res.json({})
  } catch (e) {
    if (e.code === '23505') return res.status(400).json({ message: 'E-mail déjà utilisé.' })
    next(e)
  }
}
