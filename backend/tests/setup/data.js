import bcrypt from "bcryptjs";
import pool from "../../src/config/database.js";

export const MDP = "MotDePasse-test1";

export const un = async (sql, params) => (await pool.query(sql, params)).rows[0];

let n = 0;
export const unique = (prefixe) => `${prefixe}-${Date.now()}-${n++}`;

export const creerGroupe = async () =>
  (await un("INSERT INTO groupes (nom_groupe) VALUES ($1) RETURNING id_groupe", [unique("G")])).id_groupe;

export async function creerUtilisateur({ role = "etudiant", actif = true } = {}) {
  const groupe = role === "etudiant" ? await creerGroupe() : null;
  return un(
    `INSERT INTO utilisateurs (nom, email, mot_de_passe_hash, role, id_groupe, est_actif, doit_changer_mot_de_passe)
     VALUES ('Test', $1, $2, $3, $4, $5, FALSE) RETURNING *`,
    [`${unique(role)}@test.local`, await bcrypt.hash(MDP, 4), role, groupe, actif],
  );
}

export { pool };
