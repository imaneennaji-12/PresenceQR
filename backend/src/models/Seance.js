import pool from "../config/database.js";

class Seance {
  // Récupérer toutes les séances
  static async findAll() {
    const query = `
      SELECT
        id_session,
        id_module,
        id_groupe,
        id_enseignant,
        nom_session,
        date_heure_debut,
        date_heure_fin,
        statut,
        delai_grace_minutes,
        seuil_retard_minutes,
        date_creation
      FROM seances
      ORDER BY date_heure_debut DESC
    `;

    const result = await pool.query(query);

    return result.rows;
  }

  // Rechercher une séance par son identifiant
  static async findById(idSession) {
    const query = `
      SELECT
        id_session,
        id_module,
        id_groupe,
        id_enseignant,
        nom_session,
        date_heure_debut,
        date_heure_fin,
        statut,
        delai_grace_minutes,
        seuil_retard_minutes,
        date_creation
      FROM seances
      WHERE id_session = $1
    `;

    const result = await pool.query(query, [idSession]);

    return result.rows[0] || null;
  }

  // Récupérer les séances d'un enseignant
  static async findByEnseignant(idEnseignant) {
    const query = `
      SELECT
        id_session,
        id_module,
        id_groupe,
        id_enseignant,
        nom_session,
        date_heure_debut,
        date_heure_fin,
        statut,
        delai_grace_minutes,
        seuil_retard_minutes,
        date_creation
      FROM seances
      WHERE id_enseignant = $1
      ORDER BY date_heure_debut DESC
    `;

    const result = await pool.query(query, [idEnseignant]);

    return result.rows;
  }

  // Récupérer les séances d'un groupe
  static async findByGroupe(idGroupe) {
    const query = `
      SELECT
        id_session,
        id_module,
        id_groupe,
        id_enseignant,
        nom_session,
        date_heure_debut,
        date_heure_fin,
        statut,
        delai_grace_minutes,
        seuil_retard_minutes,
        date_creation
      FROM seances
      WHERE id_groupe = $1
      ORDER BY date_heure_debut DESC
    `;

    const result = await pool.query(query, [idGroupe]);

    return result.rows;
  }

  // Créer une séance
  static async create({
    idModule,
    idGroupe,
    idEnseignant,
    nomSession,
    dateHeureDebut,
    dateHeureFin,
    delaiGraceMinutes = 0,
    seuilRetardMinutes = 15,
  }) {
    const query = `
      INSERT INTO seances (
        id_module,
        id_groupe,
        id_enseignant,
        nom_session,
        date_heure_debut,
        date_heure_fin,
        delai_grace_minutes,
        seuil_retard_minutes
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING
        id_session,
        id_module,
        id_groupe,
        id_enseignant,
        nom_session,
        date_heure_debut,
        date_heure_fin,
        statut,
        delai_grace_minutes,
        seuil_retard_minutes,
        date_creation
    `;

    const values = [
      idModule,
      idGroupe,
      idEnseignant,
      nomSession,
      dateHeureDebut,
      dateHeureFin,
      delaiGraceMinutes,
      seuilRetardMinutes,
    ];

    const result = await pool.query(query, values);

    return result.rows[0];
  }

  // Modifier une séance
  static async update(idSession, fields) {
    const allowedFields = {
      idModule: "id_module",
      idGroupe: "id_groupe",
      nomSession: "nom_session",
      dateHeureDebut: "date_heure_debut",
      dateHeureFin: "date_heure_fin",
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
      return this.findById(idSession);
    }

    values.push(idSession);

    const query = `
      UPDATE seances
      SET ${updates.join(", ")}
      WHERE id_session = $${values.length}
      RETURNING
        id_session,
        id_module,
        id_groupe,
        id_enseignant,
        nom_session,
        date_heure_debut,
        date_heure_fin,
        statut,
        delai_grace_minutes,
        seuil_retard_minutes,
        date_creation
    `;

    const result = await pool.query(query, values);

    return result.rows[0] || null;
  }
}

export default Seance;
