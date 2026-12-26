import pool from "../config/database.js";

class JournalAudit {
  // Consulter tous les événements du journal
  static async findAll() {
    const query = `
      SELECT
        id_audit,
        id_auteur,
        action,
        table_concernee,
        enregistrement_id,
        ancienne_valeur,
        nouvelle_valeur,
        date_creation
      FROM journal_audit
      ORDER BY date_creation DESC
    `;

    const result = await pool.query(query);

    return result.rows;
  }

  // Consulter les événements d'un auteur
  static async findByAuteur(idAuteur) {
    const query = `
      SELECT
        id_audit,
        id_auteur,
        action,
        table_concernee,
        enregistrement_id,
        ancienne_valeur,
        nouvelle_valeur,
        date_creation
      FROM journal_audit
      WHERE id_auteur = $1
      ORDER BY date_creation DESC
    `;

    const result = await pool.query(query, [idAuteur]);

    return result.rows;
  }

  // Ajouter un événement au journal
  static async create({
    idAuteur = null,
    action,
    tableConcernee,
    enregistrementId = null,
    ancienneValeur = null,
    nouvelleValeur = null,
  }) {
    const query = `
      INSERT INTO journal_audit (
        id_auteur,
        action,
        table_concernee,
        enregistrement_id,
        ancienne_valeur,
        nouvelle_valeur
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING
        id_audit,
        id_auteur,
        action,
        table_concernee,
        enregistrement_id,
        ancienne_valeur,
        nouvelle_valeur,
        date_creation
    `;

    const values = [
      idAuteur,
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
