import { Router } from "express";
import crypto from "node:crypto";
import pool from "../config/database.js";

const router = Router();
const DUREE_QR = 30_000;
// À adapter aux valeurs exactes acceptées par la colonne "statut"
const STATUT = { PLANIFIEE: "brouillon", OUVERTE: "ouverte", CLOTUREE: "cloturee" };

// La base ne garde que les empreintes : le jeton en clair reste en mémoire du serveur
const secrets = new Map();
export const hacher = (v) => crypto.createHash("sha256").update(v).digest("hex");

// PROVISOIRE : à remplacer par l'utilisateur connecté quand l'authentification existera
router.use((req, res, next) => {
  req.idEnseignant = Number(process.env.ID_ENSEIGNANT_TEST);
  if (!req.idEnseignant) return res.status(401).json({ message: "Non connecté" });
  next();
});

router.get("/options", async (req, res) => {
  const modules = await pool.query(
    `SELECT m.id_module, m.nom_module FROM modules m
     JOIN enseignant_modules em ON em.id_module = m.id_module
     WHERE em.id_enseignant = $1 AND m.est_actif ORDER BY m.nom_module`,
    [req.idEnseignant]
  );
  const groupes = await pool.query(
    "SELECT id_groupe, nom_groupe FROM groupes WHERE est_actif ORDER BY nom_groupe"
  );
  res.json({ modules: modules.rows, groupes: groupes.rows });
});

router.post("/", async (req, res) => {
  const { nom, date, debut, fin, delai = 10, seuil = 15 } = req.body ?? {};
  // PostgreSQL renvoie les BIGINT en texte : on les reconvertit en nombres
  const id_module = Number(req.body?.id_module);
  const id_groupe = Number(req.body?.id_groupe);
  const entier = (v) => Number.isInteger(v) && v >= 0;
  if (!entier(id_module) || !entier(id_groupe) || !id_module || !id_groupe || !nom || !date || !debut || !fin ||
      fin <= debut || !entier(delai) || !entier(seuil)) {
    return res.status(400).json({ message: "Données invalides" });
  }
  const droit = await pool.query(
    "SELECT 1 FROM enseignant_modules WHERE id_enseignant = $1 AND id_module = $2",
    [req.idEnseignant, id_module]
  );
  if (!droit.rowCount) return res.status(403).json({ message: "Module non autorisé" });

  const { rows } = await pool.query(
    `INSERT INTO seances (id_module, id_groupe, id_enseignant, nom_session,
       date_heure_debut, date_heure_fin, statut, delai_grace_minutes,
       seuil_retard_minutes, date_creation)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW()) RETURNING id_session`,
    [id_module, id_groupe, req.idEnseignant, nom, `${date} ${debut}`, `${date} ${fin}`,
     STATUT.PLANIFIEE, delai, seuil]
  );
  res.status(201).json({ id: rows[0].id_session });
});

router.param("id", (req, res, next, id) => {
  if (!/^\d{1,9}$/.test(id)) return res.status(404).json({ message: "Séance introuvable" });
  next();
});

function changerStatut(avant, apres) {
  return async (req, res) => {
    const r = await pool.query(
      `UPDATE seances SET statut = $1
       WHERE id_session = $2 AND id_enseignant = $3 AND statut = $4`,
      [apres, req.params.id, req.idEnseignant, avant]
    );
    if (!r.rowCount) return res.status(409).json({ message: "Action impossible" });
    secrets.delete(req.params.id);
    res.json({ statut: apres });
  };
}
router.post("/:id/ouvrir", changerStatut(STATUT.PLANIFIEE, STATUT.OUVERTE));
router.post("/:id/cloturer", changerStatut(STATUT.OUVERTE, STATUT.CLOTUREE));

router.get("/:id/qr", async (req, res) => {
  const id = req.params.id;
  const seance = await pool.query(
    `SELECT 1 FROM seances WHERE id_session = $1 AND id_enseignant = $2 AND statut = $3
       AND NOW() < date_heure_fin + make_interval(mins => delai_grace_minutes)`,
    [id, req.idEnseignant, STATUT.OUVERTE]
  );
  if (!seance.rowCount) return res.status(409).json({ message: "Séance non ouverte ou terminée" });

  let s = secrets.get(id);
  if (!s || Date.now() >= s.expire) {
    s = {
      jeton: crypto.randomBytes(24).toString("base64url"),
      code: crypto.randomBytes(3).toString("hex").toUpperCase(),
      expire: Date.now() + DUREE_QR,
    };
    const valeurs = [id, hacher(s.jeton), hacher(s.code), new Date(s.expire)];
    const maj = await pool.query(
      `UPDATE seance_secrets SET jeton_qr_hash = $2, code_court_hash = $3,
         date_expiration = $4, date_modification = NOW() WHERE id_session = $1`,
      valeurs
    );
    if (!maj.rowCount) {
      await pool.query(
        `INSERT INTO seance_secrets (id_session, jeton_qr_hash, code_court_hash,
           date_expiration, date_modification) VALUES ($1,$2,$3,$4,NOW())`,
        valeurs
      );
    }
    secrets.set(id, s);
  }
  const base = process.env.URL_APP || "http://localhost:5173";
  res.json({ url: `${base}/pointage/${id}?t=${s.jeton}`, code: s.code });
});

export default router;
