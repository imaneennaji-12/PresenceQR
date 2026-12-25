import pool from "../config/database.js";

class Justification {
  // Récupérer toutes les justifications
  static async findAll() {
    const query = `
      SELECT
        id, seance_id, etudiant_id, motif,
        statut, commentaire_enseignant,
        traite_par_id, traite_le, created_at
      FROM justifications
      ORDER BY created_at DESC
    `;

    const result = await pool.query(query);
    return result.rows;
  }

  // Rechercher une justification par son identifiant
  static async findById(id) {
    const query = `
      SELECT *
      FROM justifications
      WHERE id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  // Récupérer les justifications d'un étudiant
  static async findByEtudiant(etudiantId) {
    const query = `
      SELECT *
      FROM justifications
      WHERE etudiant_id = $1
      ORDER BY created_at DESC
    `;

    const result = await pool.query(query, [etudiantId]);
    return result.rows;
  }

  // Récupérer les justifications d'une séance
  static async findBySeance(seanceId) {
    const query = `
      SELECT *
      FROM justifications
      WHERE seance_id = $1
      ORDER BY created_at DESC
    `;

    const result = await pool.query(query, [seanceId]);
    return result.rows;
  }

  // Créer une justification
  static async create({ seanceId, etudiantId, motif }) {
    const query = `
      INSERT INTO justifications (
        seance_id,
        etudiant_id,
        motif
      )
      VALUES ($1, $2, $3)
      RETURNING *
    `;

    const values = [seanceId, etudiantId, motif];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Traiter une justification
  static async traiter({
    id,
    statut,
    commentaireEnseignant = null,
    traiteParId,
  }) {
    const query = `
      UPDATE justifications
      SET
        statut = $1,
        commentaire_enseignant = $2,
        traite_par_id = $3,
        traite_le = CURRENT_TIMESTAMP
      WHERE id = $4 AND statut = 'en_attente'
      RETURNING *
    `;

    const values = [statut, commentaireEnseignant, traiteParId, id];

    const result = await pool.query(query, values);
    return result.rows[0] || null;
  }
}

export default Justification;
