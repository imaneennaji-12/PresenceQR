import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import pool from "../config/database.js";
import { exigerConnexion } from "../middlewares/auth.middleware.js";
import { exigerRole } from "../middlewares/role.middleware.js";

const router = Router();

// Problèmes de connexion dans une salle : déclarés par le professeur (l'étudiant le prévient)
router.use(exigerConnexion, exigerRole("enseignant"));

router.get("/salles", async (_req, res) => {
  const { rows } = await pool.query(
    "SELECT id_salle AS id, nom_salle AS nom FROM salles WHERE est_active ORDER BY nom_salle");
  res.json(rows);
});

// Chacun ne voit que ses propres signalements
router.get("/", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT g.id_signalement AS id, s.nom_salle AS salle, g.description, g.statut, g.date_creation AS date
     FROM signalements g JOIN salles s ON s.id_salle = g.id_salle
     WHERE g.id_auteur = $1 ORDER BY g.date_creation DESC LIMIT 50`,
    [req.user.id_utilisateur]
  );
  res.json(rows);
});

// Contre les envois répétés : 5 signalements par compte toutes les 10 minutes
const limite = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  keyGenerator: (req) => String(req.user.id_utilisateur),
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Trop de signalements. Réessayez dans quelques minutes." },
});

router.post("/", limite, async (req, res) => {
  const idSalle = Number(req.body?.id_salle);
  const description = typeof req.body?.description === "string" ? req.body.description.trim() : "";
  if (!Number.isSafeInteger(idSalle) || idSalle <= 0) return res.status(400).json({ message: "Salle invalide" });
  if (description.length < 10 || description.length > 500 || description.includes("\u0000")) {
    return res.status(400).json({ message: "Décrivez le problème en 10 à 500 caractères." });
  }
  const r = await pool.query(
    `INSERT INTO signalements (id_salle, id_auteur, description)
     SELECT id_salle, $2, $3 FROM salles WHERE id_salle = $1 AND est_active`,
    [idSalle, req.user.id_utilisateur, description]
  );
  if (!r.rowCount) return res.status(404).json({ message: "Salle introuvable" });
  res.status(201).json({ message: "Signalement envoyé à l'administration." });
});

export default router;
