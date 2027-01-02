import { afterAll, describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { MDP, creerUtilisateur, pool } from "./setup/data.js";

afterAll(() => pool.end());

describe("API PresenceQR", () => {
  it("répond sur /api/health", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe("P1-S01 : accès sans authentification", () => {
  it("refuse une route protégée sans connexion (401)", async () => {
    const res = await request(app).get("/api/auth/moi");
    expect(res.status).toBe(401);
  });

  it("accepte la même route avec une connexion valide", async () => {
    const utilisateur = await creerUtilisateur();
    const agent = request.agent(app);
    const connexion = await agent.post("/api/auth/login").send({
      email: utilisateur.email,
      motDePasse: MDP,
    });

    expect(connexion.status).toBe(200);
    const res = await agent.get("/api/auth/moi");
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(String(utilisateur.id_utilisateur));
  });
});
