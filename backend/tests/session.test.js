import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import { app, connecte } from "./setup/app-protegee.js";
import { MDP, un, pool, creerUtilisateur } from "./setup/data.js";

afterAll(() => pool.end());

const sessionsDe = async (id) =>
  Number((await un("SELECT count(*) AS n FROM session WHERE sess->>'userId' = $1", [String(id)])).n);

const dureeEnHeures = (res) => {
  const fin = res.headers["set-cookie"][0].match(/Expires=([^;]+)/i)[1];
  return (new Date(fin) - Date.now()) / 3600000;
};

describe("Session", () => {
  it("dure 8 heures par défaut", async () => {
    const { res } = await connecte();
    expect(dureeEnHeures(res)).toBeGreaterThan(7.9);
    expect(dureeEnHeures(res)).toBeLessThanOrEqual(8);
  });

  it("dure 30 jours avec « se souvenir de moi »", async () => {
    const { res } = await connecte({}, { seSouvenir: true });
    expect(dureeEnHeures(res)).toBeGreaterThan(29 * 24);
  });

  it("refuse une session expirée", async () => {
    const { u, agent } = await connecte();
    await pool.query("UPDATE session SET expire = now() - interval '1 day' WHERE sess->>'userId' = $1",
      [String(u.id_utilisateur)]);
    await agent.get("/protege").expect(401);
  });

  it("est supprimée du serveur à la déconnexion : l'ancien cookie ne sert plus", async () => {
    const { u, agent, res } = await connecte();
    const vieuxCookie = res.headers["set-cookie"][0].split(";")[0];
    await agent.post("/api/auth/logout").expect(204);
    expect(await sessionsDe(u.id_utilisateur)).toBe(0);
    await request(app).get("/protege").set("Cookie", vieuxCookie).expect(401);
  });

  it("change d'identifiant à chaque connexion (fixation de session)", async () => {
    const { u, agent, res } = await connecte();
    const avant = res.headers["set-cookie"][0].split(";")[0];
    const apres = await agent.post("/api/auth/login").send({ email: u.email, motDePasse: MDP }).expect(200);
    expect(apres.headers["set-cookie"][0].split(";")[0]).not.toBe(avant);
    await request(app).get("/protege").set("Cookie", avant).expect(401);
  });

  it("refuse un cookie modifié", async () => {
    const { res } = await connecte();
    const cookie = res.headers["set-cookie"][0].split(";")[0];
    await request(app).get("/protege").set("Cookie", cookie.slice(0, -3) + "xyz").expect(401);
  });

  it("accepte l'e-mail avec majuscules et espaces", async () => {
    const u = await creerUtilisateur();
    await request(app).post("/api/auth/login")
      .send({ email: `  ${u.email.toUpperCase()}  `, motDePasse: MDP }).expect(200);
  });

  // En HTTP, un cookie « Secure » ne serait jamais renvoyé par le navigateur
  it("n'utilise pas le drapeau Secure, car le projet est en HTTP", async () => {
    const { res } = await connecte();
    expect(res.headers["set-cookie"][0]).not.toMatch(/; Secure/i);
  });
});
