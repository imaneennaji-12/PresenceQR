import pool from "../config/database.js";

class Groupe {
  // Récupérer tous les groupes avec le nombre d'étudiants
  static async findAll() {
    const query = `
      SELECT
        g.id_groupe,
        g.code_groupe,
        g.nom_groupe,
        g.est_actif,
        g.date_creation,
        COUNT(u.id_utilisateur)::int AS nombre_etudiants
      FROM groupes g
      LEFT JOIN utilisateurs u
        ON u.id_groupe = g.id_groupe
        AND u.role = 'etudiant'
      GROUP BY g.id_groupe
      ORDER BY g.id_groupe
    `;

    const result = await pool.query(query);

    return result.rows;
  }

  // Rechercher un groupe par son identifiant
  static async findById(idGroupe) {
    const query = `
      SELECT
        g.id_groupe,
        g.code_groupe,
        g.nom_groupe,
        g.est_actif,
        g.date_creation,
        COUNT(u.id_utilisateur)::int AS nombre_etudiants
      FROM groupes g
      LEFT JOIN utilisateurs u
        ON u.id_groupe = g.id_groupe
        AND u.role = 'etudiant'
      WHERE g.id_groupe = $1
      GROUP BY g.id_groupe
    `;

    const result = await pool.query(query, [idGroupe]);

    return result.rows[0] || null;
  }

  // Rechercher un groupe par son code
  static async findByCode(codeGroupe) {
    const query = `
      SELECT
        id_groupe,
        code_groupe,
        nom_groupe,
        est_actif,
        date_creation
      FROM groupes
      WHERE code_groupe = $1
    `;

    const result = await pool.query(query, [codeGroupe]);

    return result.rows[0] || null;
  }

  // Créer un groupe avec un code généré automatiquement
  static async create({ nomGroupe }) {
    const query = `
      INSERT INTO groupes (nom_groupe)
      VALUES ($1)
      RETURNING
        id_groupe,
        code_groupe,
        nom_groupe,
        est_actif,
        date_creation
    `;

    const result = await pool.query(query, [nomGroupe]);

    return result.rows[0];
  }

  // Modifier un groupe
  static async update(idGroupe, fields) {
    const allowedFields = {
      nomGroupe: "nom_groupe",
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
      return this.findById(idGroupe);
    }

    values.push(idGroupe);

    const query = `
      UPDATE groupes
      SET ${updates.join(", ")}
      WHERE id_groupe = $${values.length}
      RETURNING
        id_groupe,
        code_groupe,
        nom_groupe,
        est_actif,
        date_creation
    `;

    const result = await pool.query(query, values);

    return result.rows[0] || null;
  }
}

export default Groupe;
