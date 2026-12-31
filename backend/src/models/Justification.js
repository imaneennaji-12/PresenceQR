import pool from "../config/database.js";

class Justification {
  // Récupérer toutes les justifications
  static async findAll() {
    const query = `
      SELECT
        id_justification,
        id_session,
        id_etudiant,
        motif,
        statut,
        commentaire_enseignant,
        id_enseignant_traitement,
        date_traitement,
        date_depot
      FROM justifications
      ORDER BY date_depot DESC
    `;

    const result = await pool.query(query);

    return result.rows;
  }

  // Rechercher une justification par son identifiant
  static async findById(idJustification) {
    const query = `
      SELECT
        id_justification,
        id_session,
        id_etudiant,
        motif,
        statut,
        commentaire_enseignant,
        id_enseignant_traitement,
        date_traitement,
        date_depot
      FROM justifications
      WHERE id_justification = $1
    `;

    const result = await pool.query(query, [idJustification]);

    return result.rows[0] || null;
  }

  // Récupérer les justifications d'un étudiant
  static async findByEtudiant(idEtudiant) {
    const query = `
      SELECT
        id_justification,
        id_session,
        id_etudiant,
        motif,
        statut,
        commentaire_enseignant,
        id_enseignant_traitement,
        date_traitement,
        date_depot
      FROM justifications
      WHERE id_etudiant = $1
      ORDER BY date_depot DESC
    `;

    const result = await pool.query(query, [idEtudiant]);

    return result.rows;
  }

  // Récupérer les justifications d'une séance
  static async findBySeance(idSession) {
    const query = `
      SELECT
        id_justification,
        id_session,
        id_etudiant,
        motif,
        statut,
        commentaire_enseignant,
        id_enseignant_traitement,
        date_traitement,
        date_depot
      FROM justifications
      WHERE id_session = $1
      ORDER BY date_depot DESC
    `;

    const result = await pool.query(query, [idSession]);

    return result.rows;
  }

  // Créer une justification
  static async create({ idSession, idEtudiant, motif }) {
    const query = `
      INSERT INTO justifications (
        id_session,
        id_etudiant,
        motif
      )
      VALUES ($1, $2, $3)
      RETURNING
        id_justification,
        id_session,
        id_etudiant,
        motif,
        statut,
        commentaire_enseignant,
        id_enseignant_traitement,
        date_traitement,
        date_depot
    `;

    const values = [idSession, idEtudiant, motif];

    const result = await pool.query(query, values);

    return result.rows[0];
  }

  // Traiter une justification
  static async traiter({
    idJustification,
    statut,
    commentaireEnseignant = null,
    idEnseignantTraitement,
  }) {
    const query = `
      UPDATE justifications
      SET
        statut = $1,
        commentaire_enseignant = $2,
        id_enseignant_traitement = $3,
        date_traitement = CURRENT_TIMESTAMP
      WHERE id_justification = $4
        AND statut = 'en_attente'
      RETURNING
        id_justification,
        id_session,
        id_etudiant,
        motif,
        statut,
        commentaire_enseignant,
        id_enseignant_traitement,
        date_traitement,
        date_depot
    `;

    const values = [
      statut,
      commentaireEnseignant,
      idEnseignantTraitement,
      idJustification,
    ];

    const result = await pool.query(query, values);

    return result.rows[0] || null;
  }
}

export default Justification;
