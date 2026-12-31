import pool from "../config/database.js";

class Utilisateur {
  // Rechercher un utilisateur par son identifiant
  static async findById(idUtilisateur) {
    const query = `
      SELECT
        id_utilisateur,
        nom,
        email,
        role,
        id_groupe,
        est_actif,
        doit_changer_mot_de_passe,
        date_creation
      FROM utilisateurs
      WHERE id_utilisateur = $1
    `;

    const result = await pool.query(query, [idUtilisateur]);

    return result.rows[0] || null;
  }

  // Rechercher un utilisateur par son email
  // Le hash est nécessaire pour vérifier le mot de passe au login.
  static async findByEmail(email) {
    const query = `
      SELECT
        id_utilisateur,
        nom,
        email,
        mot_de_passe_hash,
        role,
        id_groupe,
        est_actif,
        doit_changer_mot_de_passe,
        date_creation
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
        id_utilisateur,
        nom,
        email,
        role,
        id_groupe,
        est_actif,
        doit_changer_mot_de_passe,
        date_creation
      FROM utilisateurs
      ORDER BY id_utilisateur
    `;

    const result = await pool.query(query);

    return result.rows;
  }

  // Créer un nouvel utilisateur
  static async create({ nom, email, motDePasseHash, role, idGroupe = null }) {
    const query = `
      INSERT INTO utilisateurs (
        nom,
        email,
        mot_de_passe_hash,
        role,
        id_groupe
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING
        id_utilisateur,
        nom,
        email,
        role,
        id_groupe,
        est_actif,
        doit_changer_mot_de_passe,
        date_creation
    `;

    const values = [nom, email, motDePasseHash, role, idGroupe];

    const result = await pool.query(query, values);

    return result.rows[0];
  }

  // Modifier les informations d'un utilisateur
  static async update(idUtilisateur, fields) {
    const allowedFields = {
      nom: "nom",
      email: "email",
      role: "role",
      idGroupe: "id_groupe",
      estActif: "est_actif",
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
      return this.findById(idUtilisateur);
    }

    values.push(idUtilisateur);

    const query = `
      UPDATE utilisateurs
      SET ${updates.join(", ")}
      WHERE id_utilisateur = $${values.length}
      RETURNING
        id_utilisateur,
        nom,
        email,
        role,
        id_groupe,
        est_actif,
        doit_changer_mot_de_passe,
        date_creation
    `;

    const result = await pool.query(query, values);

    return result.rows[0] || null;
  }

  // Désactiver un compte utilisateur
  static async deactivate(idUtilisateur) {
    const query = `
      UPDATE utilisateurs
      SET est_actif = FALSE
      WHERE id_utilisateur = $1
      RETURNING
        id_utilisateur,
        nom,
        email,
        role,
        id_groupe,
        est_actif,
        doit_changer_mot_de_passe,
        date_creation
    `;

    const result = await pool.query(query, [idUtilisateur]);

    return result.rows[0] || null;
  }
}

export default Utilisateur;
