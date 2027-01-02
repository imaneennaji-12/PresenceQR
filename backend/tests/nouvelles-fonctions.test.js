import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import { MDP, creerUtilisateur, pool } from "./setup/data.js";

const anonyme = () => request(app);
async function connecte(role) {
  const u = await creerUtilisateur({ role });
  const agent = request.agent(app);
  await agent.post("/api/auth/login").send({ email: u.email, motDePasse: MDP }).expect(200);
  return { u, agent };
}
const un = async (sql, v) => (await pool.query(sql, v)).rows[0];

let prof, autreProf, etudiant, admin, salle, salle2, seance, seance2;
beforeAll(async () => {
  [prof, autreProf, etudiant, admin] = await Promise.all(
    ["enseignant", "enseignant", "etudiant", "administrateur"].map(connecte));
  salle = (await admin.agent.post("/api/admin/salles").send({ nom: "Salle A" }).expect(201)).body.id;
  salle2 = (await admin.agent.post("/api/admin/salles").send({ nom: "Salle B" }).expect(201)).body.id;
  const m = await un("INSERT INTO modules (nom_module) VALUES ('Essai nouvelles fonctions') RETURNING id_module");
  const creer = async (p, debut) => (await un(
    `INSERT INTO seances (id_module, id_groupe, id_enseignant, nom_session, date_heure_debut, date_heure_fin, statut)
     VALUES ($1, $2, $3, 'S', $4::timestamptz, $4::timestamptz + interval '2 hours', 'brouillon') RETURNING id_session`,
    [m.id_module, etudiant.u.id_groupe, p.u.id_utilisateur, debut])).id_session;
  seance = await creer(prof, "2031-01-10T08:30:00Z");
  seance2 = await creer(autreProf, "2031-01-10T09:00:00Z");
});

describe("Salles libres", () => {
  it("refuse une personne non connectée et un étudiant", async () => {
    await anonyme().get("/api/seances/salles").expect(401);
    await etudiant.agent.get("/api/seances/salles").expect(403);
  });
  it("refuse de changer la salle de la séance d'un collègue", async () => {
    await autreProf.agent.put(`/api/seances/${seance}/salle`).send({ id_salle: salle }).expect(404);
  });
  it("refuse une salle déjà occupée sur le même créneau", async () => {
    await prof.agent.put(`/api/seances/${seance}/salle`).send({ id_salle: salle }).expect(200);
    await autreProf.agent.put(`/api/seances/${seance2}/salle`).send({ id_salle: salle }).expect(409);
    await autreProf.agent.put(`/api/seances/${seance2}/salle`).send({ id_salle: salle2 }).expect(200);
  });
});

describe("Signalement d'un problème de connexion", () => {
  const corps = () => ({ id_salle: salle, description: "Le Wi-Fi ne répond pas" });
  it("exige une connexion", async () => {
    await anonyme().post("/api/signalements").send(corps()).expect(401);
  });
  it("refuse les étudiants : ils préviennent le professeur", async () => {
    await etudiant.agent.post("/api/signalements").send(corps()).expect(403);
    await etudiant.agent.get("/api/signalements").expect(403);
  });
  it("valide la salle et la description", async () => {
    await prof.agent.post("/api/signalements").send({ id_salle: salle, description: "court" }).expect(400);
    await prof.agent.post("/api/signalements").send({ ...corps(), id_salle: "1 OR 1=1" }).expect(400);
  });
  it("chacun ne voit que les siens, seul l'admin voit tout et résout", async () => {
    await prof.agent.post("/api/signalements").send(corps()).expect(201);
    expect((await autreProf.agent.get("/api/signalements").expect(200)).body).toEqual([]);
    await prof.agent.get("/api/admin/signalements").expect(403);
    const [g] = (await admin.agent.get("/api/admin/signalements").expect(200)).body;
    await etudiant.agent.patch(`/api/admin/signalements/${g.id}`).expect(403);
    await admin.agent.patch(`/api/admin/signalements/${g.id}`).expect(200);
    await admin.agent.patch(`/api/admin/signalements/${g.id}`).expect(409);
  });
  it("limite les envois répétés", async () => {
    const codes = [];
    for (let k = 0; k < 7; k++) codes.push((await autreProf.agent.post("/api/signalements").send(corps())).status);
    expect(codes).toContain(429);
  });
});

