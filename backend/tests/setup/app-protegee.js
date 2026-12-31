import express from "express";
import request from "supertest";
import brancherAuth from "../../src/auth/auth.setup.js";
import { exigerConnexion } from "../../src/middlewares/auth.middleware.js";
import { exigerRole } from "../../src/middlewares/role.middleware.js";
import { MDP, creerUtilisateur } from "./data.js";

// Petite application avec de fausses routes protégées, pour tester les gardes
export const app = express();
brancherAuth(app);
const ok = (req, res) => res.json({ ok: true });
app.get("/protege", exigerConnexion, ok);
app.get("/admin", exigerConnexion, exigerRole("administrateur"), ok);
app.get("/enseignant", exigerConnexion, exigerRole("enseignant"), ok);

export async function connecte(options, extra = {}) {
  const u = await creerUtilisateur(options);
  const agent = request.agent(app);
  const res = await agent.post("/api/auth/login").send({ email: u.email, motDePasse: MDP, ...extra });
  if (res.status !== 200) throw new Error(`Connexion impossible : ${res.status}`);
  return { u, agent, res };
}
