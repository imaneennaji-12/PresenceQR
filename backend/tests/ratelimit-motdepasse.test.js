import { it, afterAll } from "vitest";
import { connecte } from "./setup/app-protegee.js";
import { pool } from "./setup/data.js";

afterAll(() => pool.end());

it("P1-S16 : limite les essais de l'ancien mot de passe", async () => {
  const { agent } = await connecte();
  const essai = () => agent.post("/api/auth/mot-de-passe").send({ ancien: "faux-mdp", nouveau: "Nouveau-mdp-2026" });
  for (let i = 0; i < 10; i++) await essai().expect(400);
  await essai().expect(429);
}, 30000);
