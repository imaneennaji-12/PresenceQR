import { it, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { MDP, pool, creerUtilisateur } from "./setup/data.js";

afterAll(() => pool.end());

it("P1-S16 : les connexions réussies ne comptent pas (toute une classe peut se connecter)", async () => {
  const u = await creerUtilisateur();
  for (let i = 0; i < 25; i++) {
    await request(app).post("/api/auth/login").send({ email: u.email, motDePasse: MDP }).expect(200);
  }
}, 30000);
