import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import { app, connecte } from "./setup/app-protegee.js";
import { pool } from "./setup/data.js";

afterAll(() => pool.end());

describe("Accès selon le rôle (P1-S01)", () => {
  it.each(["/protege", "/admin", "/enseignant"])("refuse %s sans connexion", async (route) => {
    await request(app).get(route).expect(401);
  });

  it.each([
    ["etudiant", "/protege", 200],
    ["etudiant", "/admin", 403],
    ["etudiant", "/enseignant", 403],
    ["enseignant", "/enseignant", 200],
    ["enseignant", "/admin", 403],
    ["administrateur", "/admin", 200],
    ["administrateur", "/enseignant", 403],
  ])("%s sur %s : %i", async (role, route, code) => {
    const { agent } = await connecte({ role });
    await agent.get(route).expect(code);
  });

  it("ignore un rôle envoyé par le navigateur", async () => {
    const { agent } = await connecte();
    await agent.get("/admin?role=administrateur").set("X-Role", "administrateur").expect(403);
  });

  it("applique un changement de rôle sans attendre une reconnexion", async () => {
    const { u, agent } = await connecte({ role: "administrateur" });
    await agent.get("/admin").expect(200);
    await pool.query("UPDATE utilisateurs SET role = 'enseignant' WHERE id_utilisateur = $1", [u.id_utilisateur]);
    await agent.get("/admin").expect(403);
  });

  it("P1-F38 : bloque les routes tant que le mot de passe initial n'est pas changé", async () => {
    const { u, agent } = await connecte();
    await pool.query("UPDATE utilisateurs SET doit_changer_mot_de_passe = TRUE WHERE id_utilisateur = $1",
      [u.id_utilisateur]);
    await agent.get("/protege").expect(403);
    const moi = await agent.get("/api/auth/moi").expect(200);
    expect(moi.body.doitChanger).toBe(true);
    await agent.post("/api/auth/mot-de-passe")
      .send({ ancien: "MotDePasse-test1", nouveau: "Nouveau-mdp-2026" }).expect(204);
    await agent.get("/protege").expect(200);
  });
});
