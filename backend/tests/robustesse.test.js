import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { pool } from "./setup/data.js";

afterAll(() => pool.end());

const login = () => request(app).post("/api/auth/login");

describe("Entrées anormales", () => {
  it("refuse une demande vide", async () => {
    await login().send({}).expect(400);
  });

  it("refuse un envoi par formulaire (pas du JSON)", async () => {
    await login().type("form").send("email=a@b.c&motDePasse=x").expect(400);
  });

  it("refuse un corps de plus de 10 Ko", async () => {
    await login()
      .send({ email: "a@b.c", motDePasse: "a".repeat(20000) })
      .expect(413);
  });

  it("résiste à une injection SQL dans le mot de passe", async () => {
    await login()
      .send({
        email: "a@b.c",
        motDePasse: "' OR 1=1; DROP TABLE utilisateurs; --",
      })
      .expect(401);
    expect(
      (await pool.query("SELECT count(*) FROM utilisateurs")).rows,
    ).toHaveLength(1);
  });

  it("n'autorise pas un autre site à lire les réponses (CORS)", async () => {
    const res = await request(app)
      .get("/api/health")
      .set("Origin", "http://pirate.example");
    expect(res.headers["access-control-allow-origin"]).not.toBe(
      "http://pirate.example",
    );
    expect(res.headers["access-control-allow-origin"]).not.toBe("*");
  });
});

describe("Problèmes connus, à corriger", () => {
  it("une erreur ne doit pas montrer le code interne du serveur", async () => {
    const res = await login()
      .set("Content-Type", "application/json")
      .send("{pas du json");
    expect(res.text).not.toMatch(/node_modules|at \S+ \(/);
  });

  it("le serveur ne doit pas annoncer qu'il utilise Express", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});
