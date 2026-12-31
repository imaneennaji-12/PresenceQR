import { describe, it, expect, afterAll } from "vitest";
import { connecte } from "./setup/app-protegee.js";
import { MDP, un, pool } from "./setup/data.js";

afterAll(() => pool.end());

const changer = (agent, ancien, nouveau) =>
  agent.post("/api/auth/mot-de-passe").send({ ancien, nouveau });

const empreinte = async (id) =>
  (await un("SELECT mot_de_passe_hash AS h FROM utilisateurs WHERE id_utilisateur = $1", [id])).h;

describe("Changement du mot de passe (P1-S17)", () => {
  it("enregistre une empreinte bcrypt (coût 12), jamais le mot de passe", async () => {
    const { u, agent } = await connecte();
    await changer(agent, MDP, "Nouveau-mdp-2026").expect(204);
    const h = await empreinte(u.id_utilisateur);
    expect(h).toMatch(/^\$2[aby]\$12\$/);
    expect(h).not.toContain("Nouveau-mdp-2026");
  });

  it.each([
    ["7 caractères", "a".repeat(7), 400],
    ["8 caractères", "a".repeat(8), 204],
    ["72 octets", "a".repeat(72), 204],
    ["73 octets", "a".repeat(73), 400],
    ["37 lettres accentuées (74 octets)", "é".repeat(37), 400],
    ["identique à l'ancien", MDP, 400],
  ])("%s : %s", async (_nom, nouveau, code) => {
    const { agent } = await connecte();
    await changer(agent, MDP, nouveau).expect(code);
  });

  it("refuse un ancien mot de passe faux, sans rien modifier", async () => {
    const { u, agent } = await connecte();
    const avant = await empreinte(u.id_utilisateur);
    await changer(agent, "pas-le-bon", "Nouveau-mdp-2026").expect(400);
    expect(await empreinte(u.id_utilisateur)).toBe(avant);
  });

  it("ne modifie que le compte connecté, même si un autre identifiant est envoyé", async () => {
    const victime = (await connecte()).u;
    const { agent } = await connecte();
    const avant = await empreinte(victime.id_utilisateur);
    await agent.post("/api/auth/mot-de-passe")
      .send({ ancien: MDP, nouveau: "Nouveau-mdp-2026", id_utilisateur: victime.id_utilisateur }).expect(204);
    expect(await empreinte(victime.id_utilisateur)).toBe(avant);
  });
});
