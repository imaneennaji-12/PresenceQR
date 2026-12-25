import pool from "../config/database.js";

class SeanceSecret {
  // Rechercher les secrets d'une séance
  static async findBySeance(seanceId) {
    const query = `
      SELECT
        id,
        seance_id,
        jeton_qr_hash,
        code_court_hash,
        expire_at,
        updated_at
      FROM seance_secrets
      WHERE seance_id = $1
    `;

    const result = await pool.query(query, [seanceId]);

    return result.rows[0] || null;
  }

  // Créer les secrets d'une séance
  static async create({ seanceId, jetonQrHash, codeCourtHash, expireAt }) {
    const query = `
      INSERT INTO seance_secrets (
        seance_id,
        jeton_qr_hash,
        code_court_hash,
        expire_at
      )
      VALUES ($1, $2, $3, $4)
      RETURNING
        id,
        seance_id,
        jeton_qr_hash,
        code_court_hash,
        expire_at,
        updated_at
    `;

    const values = [seanceId, jetonQrHash, codeCourtHash, expireAt];

    const result = await pool.query(query, values);

    return result.rows[0];
  }

  // Mettre à jour les secrets d'une séance
  static async update(seanceId, { jetonQrHash, codeCourtHash, expireAt }) {
    const query = `
      UPDATE seance_secrets
      SET
        jeton_qr_hash = $1,
        code_court_hash = $2,
        expire_at = $3,
        updated_at = CURRENT_TIMESTAMP
      WHERE seance_id = $4
      RETURNING
        id,
        seance_id,
        jeton_qr_hash,
        code_court_hash,
        expire_at,
        updated_at
    `;

    const values = [jetonQrHash, codeCourtHash, expireAt, seanceId];

    const result = await pool.query(query, values);

    return result.rows[0] || null;
  }
}

export default SeanceSecret;
