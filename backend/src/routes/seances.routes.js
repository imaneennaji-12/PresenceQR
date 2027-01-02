import { Router } from "express";
import crypto from "node:crypto";
import pool from "../config/database.js";
import { exigerConnexion } from "../middlewares/auth.middleware.js";
import { exigerRole } from "../middlewares/role.middleware.js";

import { predictSession } from "../../../ml/src/predict.js";

const router = Router();
const DUREE_QR = 60_000;
// À adapter aux valeurs exactes acceptées par la colonne "statut"
const STATUT = { PLANIFIEE: "brouillon", OUVERTE: "ouverte", CLOTUREE: "cloturee" };

// La base ne garde que les empreintes : le jeton en clair reste en mémoire du serveur
const secrets = new Map();
export const hacher = (v) => crypto.createHash("sha256").update(v).digest("hex");

// Toutes les routes : professeur connecté uniquement
router.use(exigerConnexion, exigerRole("enseignant"), (req, res, next) => {
  req.idEnseignant = req.user.id_utilisateur;
  next();
});

// Refuse les dates qui n'existent pas (ex. 2026-02-30) et les heures mal écrites
const dateValide = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
const heureValide = (h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h);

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

// Les séances du professeur connecté
router.get("/", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT s.id_session AS id, s.nom_session AS nom, s.statut,
       s.date_heure_debut AS debut, s.date_heure_fin AS fin,
       m.nom_module AS module, g.nom_groupe AS groupe
     FROM seances s
     JOIN modules m ON m.id_module = s.id_module
     JOIN groupes g ON g.id_groupe = s.id_groupe
     WHERE s.id_enseignant = $1
     ORDER BY s.date_heure_debut DESC`,
    [req.idEnseignant]
  );
  res.json(rows);
});

// Bilan d'un module pour un groupe : séances terminées du professeur connecté
router.get("/bilan", async (req, res) => {
  const module = Number(req.query.module);
  const groupe = Number(req.query.groupe);
  if (!Number.isSafeInteger(module) || !Number.isSafeInteger(groupe) || module <= 0 || groupe <= 0) {
    return res.status(400).json({ message: "Module ou groupe invalide" });
  }
  const { rows } = await pool.query(
    `WITH terminees AS (
       SELECT id_session, nom_session, date_heure_debut FROM seances
       WHERE id_enseignant = $1 AND id_module = $2 AND id_groupe = $3
         AND (statut = 'cloturee' OR (statut = 'ouverte' AND NOW() >
              date_heure_fin + make_interval(mins => delai_grace_minutes)))
     )
     SELECT t.id_session, t.nom_session, t.date_heure_debut,
            u.id_utilisateur, u.nom, (p.id_presence IS NOT NULL) AS present
     FROM terminees t
     JOIN utilisateurs u ON u.id_groupe = $3 AND u.role = 'etudiant' AND u.est_actif
     LEFT JOIN presences p ON p.id_session = t.id_session AND p.id_etudiant = u.id_utilisateur
     ORDER BY t.date_heure_debut, t.id_session, u.nom`,
    [req.idEnseignant, module, groupe]
  );

  const regrouper = (cle, nom) => {
    const groupes = new Map();
    for (const l of rows) {
      const g = groupes.get(l[cle]) ?? { id: l[cle], nom: l[nom], total: 0, presences: 0 };
      g.total += 1;
      if (l.present) g.presences += 1;
      groupes.set(l[cle], g);
    }
    return [...groupes.values()].map((g) => ({ ...g, taux: Math.round((100 * g.presences) / g.total) }));
  };

  res.json({
    seances: regrouper("id_session", "nom_session"),
    etudiants: regrouper("id_utilisateur", "nom"),
  });
});

router.post("/", async (req, res) => {
  const { nom, date, debut, fin, delai = 10, seuil = 15 } = req.body ?? {};
  // PostgreSQL renvoie les BIGINT en texte : on les reconvertit en nombres
  const id_module = Number(req.body?.id_module);
  const id_groupe = Number(req.body?.id_groupe);
  const entier = (v) => Number.isSafeInteger(v) && v >= 0;
  if (!entier(id_module) || !entier(id_groupe) || !id_module || !id_groupe || !nom || !date || !debut || !fin ||
      fin <= debut || typeof nom !== "string" || nom.length > 100 ||
      !dateValide(date) || !heureValide(debut) || !heureValide(fin) || delai > 240 || seuil > 240 || !entier(delai) || !entier(seuil)) {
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

// Salles : une salle est occupée si une séance non clôturée l'utilise sur le même créneau.
// Le professeur ne voit que « libre » ou « occupée », jamais la séance d'un collègue.
const CHEVAUCHE = `o.statut <> 'cloturee'
  AND o.date_heure_debut < $2
  AND o.date_heure_fin + make_interval(mins => o.delai_grace_minutes) > $1`;

router.get("/salles", async (req, res) => {
  const choix = String(req.query.seance ?? "");
  let debut = new Date(), fin = new Date(Date.now() + 60_000), exclue = 0;
  if (choix) {
    if (!/^\d{1,9}$/.test(choix)) return res.status(404).json({ message: "Séance introuvable" });
    const s = await pool.query(
      `SELECT date_heure_debut AS debut,
              date_heure_fin + make_interval(mins => delai_grace_minutes) AS fin
       FROM seances WHERE id_session = $1 AND id_enseignant = $2 AND statut <> 'cloturee'`,
      [choix, req.idEnseignant]
    );
    if (!s.rowCount) return res.status(404).json({ message: "Séance introuvable" });
    ({ debut, fin } = s.rows[0]);
    exclue = choix;
  }
  const { rows } = await pool.query(
    `SELECT sa.id_salle AS id, sa.nom_salle AS nom, NOT EXISTS (
       SELECT 1 FROM seances o WHERE o.id_salle = sa.id_salle AND o.id_session <> $3 AND ${CHEVAUCHE}
     ) AS libre
     FROM salles sa WHERE sa.est_active ORDER BY sa.nom_salle`,
    [debut, fin, exclue]
  );
  const miennes = await pool.query(
    `SELECT s.id_session AS id, s.nom_session AS nom, s.date_heure_debut AS debut,
            s.id_salle, sa.nom_salle AS salle
     FROM seances s LEFT JOIN salles sa ON sa.id_salle = s.id_salle
     WHERE s.id_enseignant = $1 AND s.statut <> 'cloturee' ORDER BY s.date_heure_debut`,
    [req.idEnseignant]
  );
  res.json({ salles: rows, seances: miennes.rows });
});

router.param("id", (req, res, next, id) => {
  if (!/^\d{1,9}$/.test(id)) return res.status(404).json({ message: "Séance introuvable" });
  next();
});

// Choisir ou changer la salle d'une de ses séances, avec journal d'audit
router.put("/:id/salle", async (req, res) => {
  const idSalle = Number(req.body?.id_salle);
  if (!Number.isSafeInteger(idSalle) || idSalle <= 0) return res.status(400).json({ message: "Salle invalide" });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const refuser = async (statut, message) => {
      await client.query("ROLLBACK");
      res.status(statut).json({ message });
    };
    // Le verrou sur la salle empêche deux professeurs de la prendre en même temps
    const salle = await client.query(
      "SELECT nom_salle FROM salles WHERE id_salle = $1 AND est_active FOR UPDATE", [idSalle]);
    if (!salle.rowCount) return await refuser(404, "Salle introuvable");
    const seance = await client.query(
      `SELECT id_salle, date_heure_debut AS debut,
              date_heure_fin + make_interval(mins => delai_grace_minutes) AS fin
       FROM seances WHERE id_session = $1 AND id_enseignant = $2 AND statut <> 'cloturee'
       FOR UPDATE`,
      [req.params.id, req.idEnseignant]
    );
    if (!seance.rowCount) return await refuser(404, "Séance introuvable");
    const { debut, fin, id_salle: avant } = seance.rows[0];
    const prise = await client.query(
      `SELECT 1 FROM seances o WHERE o.id_salle = $3 AND o.id_session <> $4 AND ${CHEVAUCHE}`,
      [debut, fin, idSalle, req.params.id]
    );
    if (prise.rowCount) return await refuser(409, "Salle déjà occupée sur ce créneau");
    await client.query("UPDATE seances SET id_salle = $1 WHERE id_session = $2", [idSalle, req.params.id]);
    await client.query(
      `INSERT INTO journal_audit (id_auteur, action, table_concernee,
         enregistrement_id, ancienne_valeur, nouvelle_valeur)
       VALUES ($1, 'CHANGEMENT_SALLE', 'seances', $2, $3, $4)`,
      [req.idEnseignant, req.params.id, { id_salle: avant }, { id_salle: idSalle }]
    );
    await client.query("COMMIT");
    res.json({ message: `Salle enregistrée : ${salle.rows[0].nom_salle}` });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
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

  // Pas de QR code ni de code court (donc pas de pointage) trop tôt
  const tropTot = await pool.query(
    "SELECT 1 FROM seances WHERE id_session = $1 AND NOW() < date_heure_debut - INTERVAL '15 minutes'", [id]);
  if (tropTot.rowCount) {
    return res.status(409).json({ message: "La séance n'a pas commencé : le QR code sera disponible 15 minutes avant." });
  }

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
  res.json({ url: `${base}/pointage/${id}?t=${s.jeton}`, code: s.code,
    expireDans: Math.max(0, Math.round((s.expire - Date.now()) / 1000)) });
});

// Liste du groupe avec la présence de chacun (séance du professeur connecté seulement)
router.get("/:id/presences", async (req, res) => {
  const seance = await pool.query(
    "SELECT id_groupe FROM seances WHERE id_session = $1 AND id_enseignant = $2",
    [req.params.id, req.idEnseignant]
  );
  if (!seance.rowCount) return res.status(404).json({ message: "Séance introuvable" });

  const { rows } = await pool.query(
    `SELECT u.id_utilisateur AS id, u.nom, p.statut, p.date_heure_pointage AS heure
     FROM utilisateurs u
     LEFT JOIN presences p ON p.id_etudiant = u.id_utilisateur AND p.id_session = $1
     WHERE u.role = 'etudiant' AND (p.id_presence IS NOT NULL
       OR (u.id_groupe = $2 AND u.est_actif))
     ORDER BY u.nom`,
    [req.params.id, seance.rows[0].id_groupe]
  );
  res.json({
    presents: rows.filter((e) => e.statut).length,
    effectif: rows.length,
    etudiants: rows,
  });
});

// Ajout ou retrait manuel, toujours tracé dans le journal d'audit (même transaction)
async function modifierPresence(req, res, travail) {
  const idEtudiant = req.params.idEtudiant;
  if (!/^\d{1,9}$/.test(idEtudiant)) return res.status(404).json({ message: "Étudiant introuvable" });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const droit = await client.query(
      `SELECT 1 FROM seances s JOIN utilisateurs u ON u.id_groupe = s.id_groupe
       WHERE s.id_session = $1 AND s.id_enseignant = $2
         AND u.id_utilisateur = $3 AND u.role = 'etudiant'`,
      [req.params.id, req.idEnseignant, idEtudiant]
    );
    const r = droit.rowCount ? await travail(client, idEtudiant) : null;
    if (!r?.rowCount) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "Action impossible" });
    }
    const ligne = r.rows[0];
    const ajout = req.method === "POST";
    await client.query(
      `INSERT INTO journal_audit (id_auteur, action, table_concernee,
         enregistrement_id, ancienne_valeur, nouvelle_valeur)
       VALUES ($1, $2, 'presences', $3, $4, $5)`,
      [req.idEnseignant, ajout ? "AJOUT_MANUEL" : "RETRAIT_MANUEL", ligne.id_presence,
       ajout ? null : ligne, ajout ? ligne : null]
    );
    await client.query("COMMIT");
    res.json({ ok: true });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

router.post("/:id/presences/:idEtudiant", async (req, res) => {
  const statut = req.body?.statut;
  if (!["present", "retard"].includes(statut)) {
    return res.status(400).json({ message: "Statut invalide" });
  }
  await modifierPresence(req, res, (client, idEtudiant) =>
    client.query(
      `INSERT INTO presences (id_session, id_etudiant, statut, origine, id_auteur)
       VALUES ($1, $2, $3, 'manuel', $4)
       ON CONFLICT (id_session, id_etudiant) DO NOTHING RETURNING *`,
      [req.params.id, idEtudiant, statut, req.idEnseignant]
    )
  );
});

router.delete("/:id/presences/:idEtudiant", async (req, res) => {
  await modifierPresence(req, res, (client, idEtudiant) =>
    client.query("DELETE FROM presences WHERE id_session = $1 AND id_etudiant = $2 RETURNING *",
      [req.params.id, idEtudiant])
  );
});

// Alertes d'assiduité (IA) : enseignant propriétaire seulement, score jamais enregistré
router.get("/:id/alertes", async (req, res) => {
  const { rows: [cible] } = await pool.query(
    "SELECT id_groupe, date_heure_debut FROM seances WHERE id_session = $1 AND id_enseignant = $2",
    [req.params.id, req.idEnseignant]
  );
  if (!cible) return res.status(404).json({ message: "Séance introuvable" });
  const sessions = await pool.query(
    "SELECT id_session, id_groupe, statut, date_heure_debut FROM seances WHERE id_groupe = $1",
    [cible.id_groupe]
  );
  const presences = await pool.query(
    `SELECT p.id_session, p.id_etudiant FROM presences p
     JOIN seances s ON s.id_session = p.id_session WHERE s.id_groupe = $1`,
    [cible.id_groupe]
  );
  const etudiants = await pool.query(
    "SELECT id_utilisateur, nom FROM utilisateurs WHERE id_groupe = $1 AND role = 'etudiant' AND est_actif",
    [cible.id_groupe]
  );
  const noms = new Map(etudiants.rows.map((e) => [e.id_utilisateur, e.nom]));
  const r = predictSession({ sessions: sessions.rows, presences: presences.rows,
    etudiants: [...noms.keys()], cible });
  res.json({ disponible: r.disponible, etudiants: r.etudiants
    .filter((e) => e.a_surveiller)
    .sort((a, b) => b.risque - a.risque)
    .map((e) => ({ id: e.id_etudiant, nom: noms.get(e.id_etudiant), explication: e.explication })) });
});

// Justifications d'une séance du professeur connecté
router.get("/:id/justifications", async (req, res) => {
  const seance = await pool.query(
    "SELECT 1 FROM seances WHERE id_session = $1 AND id_enseignant = $2",
    [req.params.id, req.idEnseignant]
  );
  if (!seance.rowCount) return res.status(404).json({ message: "Séance introuvable" });

  const { rows } = await pool.query(
    `SELECT j.id_justification, u.nom AS nom_etudiant, j.motif, j.statut,
       j.commentaire_enseignant, j.date_depot
     FROM justifications j
     JOIN utilisateurs u ON u.id_utilisateur = j.id_etudiant
     WHERE j.id_session = $1
     ORDER BY j.date_depot DESC`,
    [req.params.id]
  );
  res.json({ justifications: rows });
});

// Accepter ou refuser, une seule fois, avec journal d'audit
router.patch("/:id/justifications/:idJustification", async (req, res) => {
  const idJ = req.params.idJustification;
  const { statut, commentaire = "" } = req.body ?? {};
  if (!/^\d{1,9}$/.test(idJ) || !["acceptee", "refusee"].includes(statut) ||
      typeof commentaire !== "string" || commentaire.length > 1000) {
    return res.status(400).json({ message: "Données invalides" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows, rowCount } = await client.query(
      `UPDATE justifications j SET statut = $1, commentaire_enseignant = $2,
         id_enseignant_traitement = $3, date_traitement = NOW()
       FROM seances s
       WHERE s.id_session = j.id_session AND s.id_enseignant = $3
         AND j.id_session = $4 AND j.id_justification = $5 AND j.statut = 'en_attente'
       RETURNING j.commentaire_enseignant`,
      [statut, commentaire.trim() || null, req.idEnseignant, req.params.id, idJ]
    );
    if (!rowCount) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "Demande introuvable ou déjà traitée" });
    }
    await client.query(
      `INSERT INTO journal_audit (id_auteur, action, table_concernee,
         enregistrement_id, ancienne_valeur, nouvelle_valeur)
       VALUES ($1, 'DECISION_JUSTIFICATION', 'justifications', $2, $3, $4)`,
      [req.idEnseignant, idJ, { statut: "en_attente" },
       { statut, commentaire: rows[0].commentaire_enseignant }]
    );
    await client.query("COMMIT");
    res.json({ message: statut === "acceptee" ? "Justification acceptée." : "Justification refusée." });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});
// Clôture automatique (P1-F27) : vérifiée par le serveur, avec son heure
async function cloturerSeancesTerminees() {
  try {
    await pool.query(
      `UPDATE seances SET statut = 'cloturee'
       WHERE statut = 'ouverte'
         AND NOW() > date_heure_fin + make_interval(mins => delai_grace_minutes)`
    );
  } catch (error) {
    console.error("Clôture automatique :", error.message);
  }
}
cloturerSeancesTerminees();
setInterval(cloturerSeancesTerminees, 30_000).unref();

export default router;