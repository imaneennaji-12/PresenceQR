import pool from "../config/database.js";

class EnseignantModule {
  // Récupérer les modules d'un enseignant
  static async findByEnseignant(enseignantId) {
    const query = `
      SELECT
        em.enseignant_id,
        em.module_id,
        m.code,
        m.intitule
      FROM enseignant_modules em
      JOIN modules m ON m.id = em.module_id
      WHERE em.enseignant_id = $1
      ORDER BY m.intitule
    `;

    const result = await pool.query(query, [enseignantId]);

    return result.rows;
  }

  // Récupérer les enseignants d'un module
  static async findByModule(moduleId) {
    const query = `
      SELECT
        em.enseignant_id,
        em.module_id,
        u.nom,
        u.email
      FROM enseignant_modules em
      JOIN utilisateurs u ON u.id = em.enseignant_id
      WHERE em.module_id = $1
      ORDER BY u.nom
    `;

    const result = await pool.query(query, [moduleId]);

    return result.rows;
  }

  // Associer un enseignant à un module
  static async create({ enseignantId, moduleId }) {
    const query = `
      INSERT INTO enseignant_modules (
        enseignant_id,
        module_id
      )
      VALUES ($1, $2)
      ON CONFLICT (enseignant_id, module_id) DO NOTHING
      RETURNING enseignant_id, module_id
    `;

    const result = await pool.query(query, [enseignantId, moduleId]);

    return result.rows[0] || null;
  }

  // Retirer l'association entre un enseignant et un module
  static async delete(enseignantId, moduleId) {
    const query = `
      DELETE FROM enseignant_modules
      WHERE enseignant_id = $1
        AND module_id = $2
      RETURNING enseignant_id, module_id
    `;

    const result = await pool.query(query, [enseignantId, moduleId]);

    return result.rows[0] || null;
  }
}

export default EnseignantModule;
