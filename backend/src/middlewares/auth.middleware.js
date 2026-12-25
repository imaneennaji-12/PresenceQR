import pool from '../config/database.js'

export async function exigerSession(req, res, next) {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM utilisateurs WHERE id = $1 AND actif', [req.session.userId ?? null])
    if (!rows[0]) return res.status(401).json({ message: 'Non connecté' })
    req.user = rows[0]
    next()
  } catch (e) { next(e) }
}

// pour les autres routes : bloque aussi tant que le mot de passe initial n'est pas changé
export const exigerConnexion = [exigerSession, (req, res, next) =>
  req.user.doit_changer_mot_de_passe
    ? res.status(403).json({ message: 'Changez votre mot de passe' })
    : next()]
