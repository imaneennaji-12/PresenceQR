import pool from "../config/database.js";

class Groupe {
  // Récupérer tous les groupes
  static async findAll() {
    const query = `
      SELECT
        g.id,
        g.code,
        g.nom,
        g.actif,
        g.created_at,
        COUNT(u.id)::int AS nombre_etudiants
      FROM groupes g
      LEFT JOIN utilisateurs u
        ON u.groupe_id = g.id
        AND u.role = 'etudiant'
      GROUP BY g.id
      ORDER BY g.id
    `;

    const result = await pool.query(query);

    return result.rows;
  }

  // Rechercher un groupe par son identifiant
  static async findById(id) {
    const query = `
      SELECT
        g.id,
        g.code,
        g.nom,
        g.actif,
        g.created_at,
        COUNT(u.id)::int AS nombre_etudiants
      FROM groupes g
      LEFT JOIN utilisateurs u
        ON u.groupe_id = g.id
        AND u.role = 'etudiant'
      WHERE g.id = $1
      GROUP BY g.id
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0] || null;
  }

  // Rechercher un groupe par son code
  static async findByCode(code) {
    const query = `
      SELECT id, code, nom, actif, created_at
      FROM groupes
      WHERE code = $1
    `;

    const result = await pool.query(query, [code]);

    return result.rows[0] || null;
  }

  // Créer un groupe avec un code généré automatiquement
  // Créer un groupe avec un code généré automatiquement par PostgreSQL
  static async create({ nom }) {
    const query = `
    INSERT INTO groupes (nom)
    VALUES ($1)
    RETURNING id, code, nom, actif, created_at
  `;

    const result = await pool.query(query, [nom]);

    return result.rows[0];
  }

  // Modifier un groupe
  static async update(id, fields) {
    const allowedFields = {
      nom: "nom",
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
      UPDATE groupes
      SET ${updates.join(", ")}
      WHERE id = $${values.length}
      RETURNING id, code, nom, actif, created_at
    `;

    const result = await pool.query(query, values);

    return result.rows[0] || null;
  }
}

export default Groupe;
