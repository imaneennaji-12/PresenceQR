import pool from "../config/database.js";

class Module {
  // Récupérer tous les modules
  static async findAll() {
    const query = `
      SELECT
        id_module,
        code_module,
        nom_module,
        est_actif,
        date_creation
      FROM modules
      ORDER BY id_module
    `;

    const result = await pool.query(query);

    return result.rows;
  }

  // Rechercher un module par son identifiant
  static async findById(idModule) {
    const query = `
      SELECT
        id_module,
        code_module,
        nom_module,
        est_actif,
        date_creation
      FROM modules
      WHERE id_module = $1
    `;

    const result = await pool.query(query, [idModule]);

    return result.rows[0] || null;
  }

  // Rechercher un module par son code
  static async findByCode(codeModule) {
    const query = `
      SELECT
        id_module,
        code_module,
        nom_module,
        est_actif,
        date_creation
      FROM modules
      WHERE code_module = $1
    `;

    const result = await pool.query(query, [codeModule]);

    return result.rows[0] || null;
  }

  // Créer un module avec un code généré automatiquement par PostgreSQL
  static async create({ nomModule }) {
    const query = `
      INSERT INTO modules (nom_module)
      VALUES ($1)
      RETURNING
        id_module,
        code_module,
        nom_module,
        est_actif,
        date_creation
    `;

    const result = await pool.query(query, [nomModule]);

    return result.rows[0];
  }

  // Modifier un module
  static async update(idModule, fields) {
    const allowedFields = {
      nomModule: "nom_module",
      estActif: "est_actif",
    };

    const updates = [];
    const values = [];

    for (const [key, value] of Object.entries(fields)) {
      const column = allowedFields[key];

      if (!column) {
        throw new Error(`Champ non autorisé : ${key}`);
      }

      values.push(value);
      updates.push(`${column} = $${values.length}`);
    }

    if (updates.length === 0) {
      return this.findById(idModule);
    }

    values.push(idModule);

    const query = `
      UPDATE modules
      SET ${updates.join(", ")}
      WHERE id_module = $${values.length}
      RETURNING
        id_module,
        code_module,
        nom_module,
        est_actif,
        date_creation
    `;

    const result = await pool.query(query, values);

    return result.rows[0] || null;
  }

  // Désactiver un module
  static async deactivate(idModule) {
    const query = `
      UPDATE modules
      SET est_actif = FALSE
      WHERE id_module = $1
      RETURNING
        id_module,
        code_module,
        nom_module,
        est_actif,
        date_creation
    `;

    const result = await pool.query(query, [idModule]);

    return result.rows[0] || null;
  }
}

export default Module;
