import pool from "../config/database.js";

class Seance {
  // Récupérer toutes les séances
  static async findAll() {
    const query = `
      SELECT
        id,
        module_id,
        groupe_id,
        enseignant_id,
        intitule,
        debut,
        fin,
        statut,
        delai_grace_minutes,
        seuil_retard_minutes,
        created_at
      FROM seances
      ORDER BY debut DESC
    `;

    const result = await pool.query(query);

    return result.rows;
  }

  // Rechercher une séance par son identifiant
  static async findById(id) {
    const query = `
      SELECT *
      FROM seances
      WHERE id = $1
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0] || null;
  }

  // Récupérer les séances d'un enseignant
  static async findByEnseignant(enseignantId) {
    const query = `
      SELECT *
      FROM seances
      WHERE enseignant_id = $1
      ORDER BY debut DESC
    `;

    const result = await pool.query(query, [enseignantId]);

    return result.rows;
  }

  // Récupérer les séances d'un groupe
  static async findByGroupe(groupeId) {
    const query = `
      SELECT *
      FROM seances
      WHERE groupe_id = $1
      ORDER BY debut DESC
    `;

    const result = await pool.query(query, [groupeId]);

    return result.rows;
  }

  // Créer une séance
  static async create({
    moduleId,
    groupeId,
    enseignantId,
    intitule,
    debut,
    fin,
    delaiGraceMinutes = 0,
    seuilRetardMinutes = 15,
  }) {
    const query = `
      INSERT INTO seances (
        module_id,
        groupe_id,
        enseignant_id,
        intitule,
        debut,
        fin,
        delai_grace_minutes,
        seuil_retard_minutes
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;

    const values = [
      moduleId,
      groupeId,
      enseignantId,
      intitule,
      debut,
      fin,
      delaiGraceMinutes,
      seuilRetardMinutes,
    ];

    const result = await pool.query(query, values);

    return result.rows[0];
  }

  // Modifier une séance
  static async update(id, fields) {
    const allowedFields = {
      moduleId: "module_id",
      groupeId: "groupe_id",
      intitule: "intitule",
      debut: "debut",
      fin: "fin",
      delaiGraceMinutes: "delai_grace_minutes",
      seuilRetardMinutes: "seuil_retard_minutes",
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
      UPDATE seances
      SET ${updates.join(", ")}
      WHERE id = $${values.length}
      RETURNING *
    `;

    const result = await pool.query(query, values);

    return result.rows[0] || null;
  }
}

export default Seance;
