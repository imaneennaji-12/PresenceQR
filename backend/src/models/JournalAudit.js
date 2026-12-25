import pool from "../config/database.js";

class JournalAudit {
  // Consulter les événements du journal
  static async findAll() {
    const query = `
      SELECT
        id,
        auteur_id,
        action,
        table_concernee,
        enregistrement_id,
        ancienne_valeur,
        nouvelle_valeur,
        created_at
      FROM journal_audit
      ORDER BY created_at DESC
    `;

    const result = await pool.query(query);
    return result.rows;
  }

  // Consulter les événements d'un auteur
  static async findByAuteur(auteurId) {
    const query = `
      SELECT
        id,
        auteur_id,
        action,
        table_concernee,
        enregistrement_id,
        ancienne_valeur,
        nouvelle_valeur,
        created_at
      FROM journal_audit
      WHERE auteur_id = $1
      ORDER BY created_at DESC
    `;

    const result = await pool.query(query, [auteurId]);
    return result.rows;
  }

  // Ajouter un événement au journal
  static async create({
    auteurId = null,
    action,
    tableConcernee,
    enregistrementId = null,
    ancienneValeur = null,
    nouvelleValeur = null,
  }) {
    const query = `
      INSERT INTO journal_audit (
        auteur_id,
        action,
        table_concernee,
        enregistrement_id,
        ancienne_valeur,
        nouvelle_valeur
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const values = [
      auteurId,
      action,
      tableConcernee,
      enregistrementId,
      ancienneValeur,
      nouvelleValeur,
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }
}

export default JournalAudit;
