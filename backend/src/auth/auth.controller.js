import bcrypt from "bcryptjs";
import pool from "../config/database.js";

// sert à répondre aussi lentement quand l'e-mail n'existe pas
const FAUX_HASH = bcrypt.hashSync("inexistant", 12);
const HUIT_HEURES = 8 * 60 * 60 * 1000;
const TRENTE_JOURS = 30 * 24 * 60 * 60 * 1000;

const profil = (u) => ({
  id: u.id_utilisateur,
  nom: u.nom,
  email: u.email,
  role: u.role,
  doitChanger: u.doit_changer_mot_de_passe,
});

export async function login(req, res, next) {
  try {
    const { email, motDePasse, seSouvenir } = req.body ?? {};
    if (typeof email !== "string" || typeof motDePasse !== "string") {
      return res.status(400).json({ message: "Champs manquants" });
    }
    const { rows } = await pool.query(
      "SELECT * FROM utilisateurs WHERE lower(email) = lower($1)",
      [email.trim()],
    );
    const u = rows[0];
    const bon = await bcrypt.compare(
      motDePasse,
      u?.mot_de_passe_hash ?? FAUX_HASH,
    );
    if (!u || !u.est_actif || !bon) {
      return res.status(401).json({ message: "Identifiants incorrects" });
    }
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.userId = u.id_utilisateur;
      req.session.cookie.maxAge =
        seSouvenir === true ? TRENTE_JOURS : HUIT_HEURES;
      res.json(profil(u));
    });
  } catch (e) {
    next(e);
  }
}

export function logout(req, res, next) {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie("connect.sid").sendStatus(204);
  });
}

export const moi = (req, res) => res.json(profil(req.user));

export async function changerMotDePasse(req, res, next) {
  try {
    const { ancien, nouveau } = req.body ?? {};
    if (
      typeof ancien !== "string" ||
      typeof nouveau !== "string" ||
      nouveau.length < 8 ||
      Buffer.byteLength(nouveau) > 72 ||
      nouveau === ancien
    ) {
      return res
        .status(400)
        .json({ message: "8 à 72 caractères, différent de l’ancien." });
    }
    if (!(await bcrypt.compare(ancien, req.user.mot_de_passe_hash))) {
      return res
        .status(400)
        .json({ message: "Ancien mot de passe incorrect." });
    }
    await pool.query(
      "UPDATE utilisateurs SET mot_de_passe_hash = $1,doit_changer_mot_de_passe = FALSE WHERE id_utilisateur = $2",
      [await bcrypt.hash(nouveau, 12), req.user.id_utilisateur],
    );
    // déconnecte les autres appareils
    await pool.query(
      "DELETE FROM session WHERE sess->>'userId' = $1 AND sid <> $2",
      [String(req.user.id_utilisateur), req.sessionID],
    );
    res.sendStatus(204);
  } catch (e) {
    next(e);
  }
}
