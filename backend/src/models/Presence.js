import pool from "../config/database.js";

class Presence {
  // Récupérer toutes les présences
  static async findAll() {
    const query = `
      SELECT
        id,
        seance_id,
        etudiant_id,
        heure_serveur,
        statut,
        origine,
        auteur_id
      FROM presences
      ORDER BY heure_serveur DESC
    `;

    const result = await pool.query(query);

    return result.rows;
  }

  // Rechercher une présence par son identifiant
  static async findById(id) {
    const query = `
      SELECT *
      FROM presences
      WHERE id = $1
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0] || null;
  }

  // Récupérer les présences d'un étudiant
  static async findByEtudiant(etudiantId) {
    const query = `
      SELECT
        p.id,
        p.seance_id,
        p.etudiant_id,
        p.heure_serveur,
        p.statut,
        p.origine,
        p.auteur_id
      FROM presences p
      WHERE p.etudiant_id = $1
      ORDER BY p.heure_serveur DESC
    `;

    const result = await pool.query(query, [etudiantId]);

    return result.rows;
  }

  // Récupérer les présences d'une séance
  static async findBySeance(seanceId) {
    const query = `
      SELECT
        p.id,
        p.seance_id,
        p.etudiant_id,
        p.heure_serveur,
        p.statut,
        p.origine,
        p.auteur_id
      FROM presences p
      WHERE p.seance_id = $1
      ORDER BY p.heure_serveur
    `;

    const result = await pool.query(query, [seanceId]);

    return result.rows;
  }

  // Rechercher la présence d'un étudiant pour une séance
  static async findByEtudiantAndSeance(etudiantId, seanceId) {
    const query = `
      SELECT *
      FROM presences
      WHERE etudiant_id = $1
      AND seance_id = $2
    `;

    const result = await pool.query(query, [etudiantId, seanceId]);

    return result.rows[0] || null;
  }

  // Enregistrer une présence
  static async create({
    seanceId,
    etudiantId,
    statut,
    origine,
    auteurId = null,
  }) {
    const query = `
      INSERT INTO presences (
        seance_id,
        etudiant_id,
        statut,
        origine,
        auteur_id
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    const values = [seanceId, etudiantId, statut, origine, auteurId];

    const result = await pool.query(query, values);

    return result.rows[0];
  }
}

export default Presence;
