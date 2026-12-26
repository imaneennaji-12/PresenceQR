import pool from "../config/database.js";

class EnseignantModule {
  // Récupérer les modules d'un enseignant
  static async findByEnseignant(idEnseignant) {
    const query = `
      SELECT
        em.id_enseignant,
        em.id_module,
        m.code_module,
        m.nom_module
      FROM enseignant_modules em
      JOIN modules m
        ON m.id_module = em.id_module
      WHERE em.id_enseignant = $1
      ORDER BY m.nom_module
    `;

    const result = await pool.query(query, [idEnseignant]);

    return result.rows;
  }

  // Récupérer les enseignants d'un module
  static async findByModule(idModule) {
    const query = `
      SELECT
        em.id_enseignant,
        em.id_module,
        u.nom,
        u.email
      FROM enseignant_modules em
      JOIN utilisateurs u
        ON u.id_utilisateur = em.id_enseignant
      WHERE em.id_module = $1
      ORDER BY u.nom
    `;

    const result = await pool.query(query, [idModule]);

    return result.rows;
  }

  // Associer un enseignant à un module
  static async create({ idEnseignant, idModule }) {
    const query = `
      INSERT INTO enseignant_modules (
        id_enseignant,
        id_module
      )
      VALUES ($1, $2)
      ON CONFLICT (id_enseignant, id_module) DO NOTHING
      RETURNING
        id_enseignant,
        id_module
    `;

    const result = await pool.query(query, [idEnseignant, idModule]);

    return result.rows[0] || null;
  }

  // Retirer l'association entre un enseignant et un module
  static async delete(idEnseignant, idModule) {
    const query = `
      DELETE FROM enseignant_modules
      WHERE id_enseignant = $1
        AND id_module = $2
      RETURNING
        id_enseignant,
        id_module
    `;

    const result = await pool.query(query, [idEnseignant, idModule]);

    return result.rows[0] || null;
  }
}

export default EnseignantModule;
