import pool from "../config/database.js";

class Module {
  // Récupérer tous les modules
  static async findAll() {
    const query = `
      SELECT
        id,
        code,
        intitule,
        actif,
        created_at
      FROM modules
      ORDER BY id
    `;

    const result = await pool.query(query);

    return result.rows;
  }

  // Rechercher un module par son identifiant
  static async findById(id) {
    const query = `
      SELECT
        id,
        code,
        intitule,
        actif,
        created_at
      FROM modules
      WHERE id = $1
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0] || null;
  }

  // Rechercher un module par son code
  static async findByCode(code) {
    const query = `
      SELECT
        id,
        code,
        intitule,
        actif,
        created_at
      FROM modules
      WHERE code = $1
    `;

    const result = await pool.query(query, [code]);

    return result.rows[0] || null;
  }

  // Créer un module avec un code généré automatiquement par PostgreSQL
  static async create({ intitule }) {
    const query = `
      INSERT INTO modules (intitule)
      VALUES ($1)
      RETURNING id, code, intitule, actif, created_at
    `;

    const result = await pool.query(query, [intitule]);

    return result.rows[0];
  }

  // Modifier un module
  static async update(id, fields) {
    const allowedFields = {
      intitule: "intitule",
      actif: "actif",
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
      return this.findById(id);
    }

    values.push(id);

    const query = `
      UPDATE modules
      SET ${updates.join(", ")}
      WHERE id = $${values.length}
      RETURNING id, code, intitule, actif, created_at
    `;

    const result = await pool.query(query, values);

    return result.rows[0] || null;
  }

  // Désactiver un module
  static async deactivate(id) {
    const query = `
      UPDATE modules
      SET actif = FALSE
      WHERE id = $1
      RETURNING id, code, intitule, actif, created_at
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0] || null;
  }
}

export default Module;
