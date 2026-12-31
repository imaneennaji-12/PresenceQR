import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { MDP, un, pool, creerUtilisateur } from "./setup/data.js";

afterAll(() => pool.end());

const login = (agent, email, motDePasse = MDP) =>
  agent.post("/api/auth/login").send({ email, motDePasse });

async function connecte(options) {
  const u = await creerUtilisateur(options);
  const agent = request.agent(app);
  await login(agent, u.email).expect(200);
  return { u, agent };
}

describe("Connexion (P1-F01)", () => {
  it("accepte les bons identifiants, sans renvoyer l'empreinte (P1-S17)", async () => {
    const u = await creerUtilisateur();
    const res = await login(request(app), u.email);
    expect(res.status).toBe(200);
    expect(res.body.role).toBe("etudiant");
    expect(JSON.stringify(res.body)).not.toMatch(/hash|\$2[aby]\$/);
    expect(res.headers["set-cookie"][0]).toMatch(/HttpOnly/i);
    expect(res.headers["set-cookie"][0]).toMatch(/SameSite=Lax/i);
  });

  it("répond pareil pour un mauvais mot de passe et un e-mail inconnu", async () => {
    const u = await creerUtilisateur();
    const a = await login(request(app), u.email, "mauvais-mdp");
    const b = await login(request(app), "inconnu@test.local");
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body).toEqual(b.body);
  });

  it("refuse un compte désactivé", async () => {
    const u = await creerUtilisateur({ actif: false });
    expect((await login(request(app), u.email)).status).toBe(401);
  });

  it("refuse des champs qui ne sont pas du texte", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: ["a"], motDePasse: {} });
    expect(res.status).toBe(400);
  });

  it("refuse une tentative d'injection SQL", async () => {
    expect((await login(request(app), "' OR '1'='1")).status).toBe(401);
  });
});

describe("Contrôle d'accès (P1-S01)", () => {
  it("refuse /moi sans connexion", async () => {
    await request(app).get("/api/auth/moi").expect(401);
  });

  it("refuse un cookie de session inventé", async () => {
    await request(app).get("/api/auth/moi").set("Cookie", "connect.sid=faux").expect(401);
  });

  it("accepte /moi avec une session, puis refuse après déconnexion", async () => {
    const { agent } = await connecte();
    await agent.get("/api/auth/moi").expect(200);
    await agent.post("/api/auth/logout").expect(204);
    await agent.get("/api/auth/moi").expect(401);
  });

  it("P1-F34 : coupe l'accès d'un compte désactivé pendant sa session", async () => {
    const { u, agent } = await connecte();
    await pool.query("UPDATE utilisateurs SET est_actif = FALSE WHERE id_utilisateur = $1", [u.id_utilisateur]);
    await agent.get("/api/auth/moi").expect(401);
  });
});

describe("Mot de passe (P1-F36)", () => {
  const changer = (agent, ancien, nouveau) =>
    agent.post("/api/auth/mot-de-passe").send({ ancien, nouveau });

  it("refuse sans connexion", async () => {
    await changer(request(app), MDP, "Nouveau-mdp-2026").expect(401);
  });

  it("refuse un mot de passe trop court", async () => {
    const { agent } = await connecte();
    await changer(agent, MDP, "court").expect(400);
  });

  it("P1-S06 : ignore un rôle envoyé avec la demande", async () => {
    const { u, agent } = await connecte();
    await agent
      .post("/api/auth/mot-de-passe")
      .send({ ancien: MDP, nouveau: "Nouveau-mdp-2026", role: "administrateur" })
      .expect(204);
    const apres = await un("SELECT role FROM utilisateurs WHERE id_utilisateur = $1", [u.id_utilisateur]);
    expect(apres.role).toBe("etudiant");
  });

  it("change le mot de passe et déconnecte les autres appareils", async () => {
    const { u, agent } = await connecte();
    const autre = request.agent(app);
    await login(autre, u.email).expect(200);

    await changer(agent, MDP, "Nouveau-mdp-2026").expect(204);

    await autre.get("/api/auth/moi").expect(401);
    expect((await login(request(app), u.email)).status).toBe(401);
    expect((await login(request(app), u.email, "Nouveau-mdp-2026")).status).toBe(200);
  });
});
