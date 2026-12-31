import { describe, it, expect, afterAll } from "vitest";
import { un, unique, pool, creerGroupe, creerUtilisateur } from "./setup/data.js";

afterAll(() => pool.end());

async function seanceOuverte() {
  const groupe = await creerGroupe();
  const { id_module } = await un("INSERT INTO modules (nom_module) VALUES ($1) RETURNING id_module", [unique("M")]);
  const prof = await creerUtilisateur({ role: "enseignant" });
  const { id_session } = await un(
    `INSERT INTO seances (id_module, id_groupe, id_enseignant, nom_session, date_heure_debut, date_heure_fin, statut)
     VALUES ($1, $2, $3, 'Cours', now(), now() + interval '2 hours', 'ouverte') RETURNING id_session`,
    [id_module, groupe, prof.id_utilisateur]);
  return id_session;
}

const sansRole = () =>
  un(
    `INSERT INTO utilisateurs (nom, email, mot_de_passe_hash, id_groupe)
     VALUES ('Test', $1, 'x', $2) RETURNING role, doit_changer_mot_de_passe`,
    [`${unique("sr")}@test.local`, groupeCommun]);
let groupeCommun;

const viderJournal = async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("TRUNCATE journal_audit");
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
};

describe("Règles garanties par la base", () => {
  it("refuse un étudiant sans groupe", async () => {
    await expect(
      pool.query(`INSERT INTO utilisateurs (nom, email, mot_de_passe_hash, role)
                  VALUES ('T', 'sg@test.local', 'x', 'etudiant')`),
    ).rejects.toMatchObject({ constraint: "chk_etudiant_groupe" });
  });

  it("P1-S02 et S03 : une seule présence, à l'heure du serveur", async () => {
    const seance = await seanceOuverte();
    const etu = await creerUtilisateur();
    const pointer = () =>
      un(`INSERT INTO presences (id_session, id_etudiant, statut, origine) VALUES ($1, $2, 'present', 'qr')
          RETURNING abs(extract(epoch FROM now() - date_heure_pointage)) AS ecart`,
        [seance, etu.id_utilisateur]);
    expect(Number((await pointer()).ecart)).toBeLessThan(5);
    await expect(pointer()).rejects.toMatchObject({ constraint: "uq_presence_session_etudiant" });
  });

  it("P1-S12 : refuse de modifier ou supprimer le journal", async () => {
    await pool.query("INSERT INTO journal_audit (action, table_concernee) VALUES ('test', 'presences')");
    await expect(pool.query("UPDATE journal_audit SET action = 'x'")).rejects.toThrow("ajout seul");
    await expect(pool.query("DELETE FROM journal_audit")).rejects.toThrow("ajout seul");
  });
});

// it.fails : on sait que ça ne marche pas encore. Une fois corrigé,
// le test passera au rouge : remplacez alors it.fails par it.
describe("Problèmes connus, à corriger", () => {
  it.fails("P1-S12 : le journal ne doit pas pouvoir être vidé (TRUNCATE)", async () => {
    await expect(viderJournal()).rejects.toThrow();
  });

  it.fails("P1-F03 : un compte sans rôle précisé doit être étudiant", async () => {
    groupeCommun = await creerGroupe();
    expect((await sansRole()).role).toBe("etudiant");
  });

  it.fails("P1-F38 : un nouveau compte doit changer son mot de passe", async () => {
    groupeCommun = await creerGroupe();
    const u = await un(
      `INSERT INTO utilisateurs (nom, email, mot_de_passe_hash, role, id_groupe)
       VALUES ('T', $1, 'x', 'etudiant', $2) RETURNING doit_changer_mot_de_passe`,
      [`${unique("np")}@test.local`, groupeCommun]);
    expect(u.doit_changer_mot_de_passe).toBe(true);
  });

  it.fails("deux comptes ne doivent pas différer seulement par les majuscules", async () => {
    const u = await creerUtilisateur({ role: "enseignant" });
    await expect(
      pool.query(`INSERT INTO utilisateurs (nom, email, mot_de_passe_hash, role)
                  VALUES ('T', $1, 'x', 'enseignant')`, [u.email.toUpperCase()]),
    ).rejects.toThrow();
  });
});
