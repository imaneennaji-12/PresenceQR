import pool from "../config/database.js";

class SeanceSecret {
  // Rechercher les secrets d'une session
  static async findBySession(idSession) {
    const query = `
      SELECT
        id_seance_secret,
        id_session,
        jeton_qr_hash,
        code_court_hash,
        date_expiration,
        date_modification
      FROM seance_secrets
      WHERE id_session = $1
    `;

    const result = await pool.query(query, [idSession]);

    return result.rows[0] || null;
  }

  // Créer les secrets d'une session
  static async create({
    idSession,
    jetonQrHash,
    codeCourtHash,
    dateExpiration,
  }) {
    const query = `
      INSERT INTO seance_secrets (
        id_session,
        jeton_qr_hash,
        code_court_hash,
        date_expiration
      )
      VALUES ($1, $2, $3, $4)
      RETURNING
        id_seance_secret,
        id_session,
        jeton_qr_hash,
        code_court_hash,
        date_expiration,
        date_modification
    `;

    const values = [idSession, jetonQrHash, codeCourtHash, dateExpiration];

    const result = await pool.query(query, values);

    return result.rows[0];
  }

  // Mettre à jour les secrets d'une session
  static async update(
    idSession,
    { jetonQrHash, codeCourtHash, dateExpiration },
  ) {
    const query = `
      UPDATE seance_secrets
      SET
        jeton_qr_hash = $1,
        code_court_hash = $2,
        date_expiration = $3,
        date_modification = CURRENT_TIMESTAMP
      WHERE id_session = $4
      RETURNING
        id_seance_secret,
        id_session,
        jeton_qr_hash,
        code_court_hash,
        date_expiration,
        date_modification
    `;

    const values = [jetonQrHash, codeCourtHash, dateExpiration, idSession];

    const result = await pool.query(query, values);

    return result.rows[0] || null;
  }
}

export default SeanceSecret;
