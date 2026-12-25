import pool from "../config/database.js";

class Utilisateur {
  // Rechercher un utilisateur par son identifiant
  static async findById(id) {
    const query = `
      SELECT
        id, nom, email, role, groupe_id,
        actif, doit_changer_mot_de_passe, created_at
      FROM utilisateurs
      WHERE id = $1
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0] || null;
  }

  // Rechercher un utilisateur par son email
  // Le hash est nécessaire pour vérifier le mot de passe au login.
  static async findByEmail(email) {
    const query = `
      SELECT *
      FROM utilisateurs
      WHERE email = $1
    `;

    const result = await pool.query(query, [email]);

    return result.rows[0] || null;
  }

  // Récupérer tous les utilisateurs sans leurs mots de passe
  static async findAll() {
    const query = `
      SELECT
        id, nom, email, role, groupe_id,
        actif, doit_changer_mot_de_passe, created_at
      FROM utilisateurs
      ORDER BY id
    `;

    const result = await pool.query(query);

    return result.rows;
  }

  // Créer un nouvel utilisateur
  static async create({ nom, email, motDePasseHash, role, groupeId = null }) {
    const query = `
      INSERT INTO utilisateurs (
        nom,
        email,
        mot_de_passe_hash,
        role,
        groupe_id
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING
        id, nom, email, role, groupe_id,
        actif, doit_changer_mot_de_passe, created_at
    `;

    const values = [nom, email, motDePasseHash, role, groupeId];

    const result = await pool.query(query, values);

    return result.rows[0];
  }
  // Modifier les informations d'un utilisateur
  static async update(id, fields) {
    const allowedFields = {
      nom: "nom",
      email: "email",
      role: "role",
      groupeId: "groupe_id",
      doitChangerMotDePasse: "doit_changer_mot_de_passe",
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

    // Aucun champ à modifier
    if (updates.length === 0) {
      return this.findById(id);
    }

    values.push(id);

    const query = `
    UPDATE utilisateurs
    SET ${updates.join(", ")}
    WHERE id = $${values.length}
    RETURNING
      id, nom, email, role, groupe_id,
      actif, doit_changer_mot_de_passe, created_at
  `;

    const result = await pool.query(query, values);

    return result.rows[0] || null;
  }
  // Désactiver un compte utilisateur
  static async deactivate(id) {
    const query = `
    UPDATE utilisateurs
    SET actif = FALSE
    WHERE id = $1
    RETURNING
      id, nom, email, role, groupe_id,
      actif, doit_changer_mot_de_passe, created_at
  `;

    const result = await pool.query(query, [id]);

    return result.rows[0] || null;
  }
}

export default Utilisateur;
