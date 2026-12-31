import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("API PresenceQR", () => {
  it("répond sur /api/health", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe("P1-S01 : accès sans authentification", () => {
  it.todo("refuse une route protégée sans connexion (401)");
  it.todo("accepte la même route avec une connexion valide");
});
