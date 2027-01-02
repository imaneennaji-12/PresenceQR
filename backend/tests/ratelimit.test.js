import { it, expect, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { pool } from "./setup/data.js";

afterAll(() => pool.end());

// J'ai mis ce test à part pour que le blocage ne gêne pas les autres
it("P1-S16 : bloque après 10 échecs de connexion", async () => {
  const essai = () =>
    request(app).post("/api/auth/login").send({ email: "x@test.local", motDePasse: "faux" });
  for (let i = 0; i < 10; i++) expect((await essai()).status).toBe(401);
  expect((await essai()).status).toBe(429);
  // un autre compte n'est pas bloqué par les erreurs du premier
  const autre = await request(app).post("/api/auth/login").send({ email: "y@test.local", motDePasse: "faux" });
  expect(autre.status).toBe(401);
}, 30000);
