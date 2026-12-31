import { it, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { MDP, pool, creerUtilisateur } from "./setup/data.js";

afterAll(() => pool.end());

it("P1-S16 : ni un bon mot de passe ni une fausse adresse IP ne lèvent le blocage", async () => {
  const u = await creerUtilisateur();
  const essai = (motDePasse) => request(app).post("/api/auth/login").send({ email: u.email, motDePasse });
  for (let i = 0; i < 10; i++) await essai("faux").expect(401);
  await essai(MDP).expect(429);
  await essai("faux").set("X-Forwarded-For", "10.9.8.7").expect(429);
}, 30000);
