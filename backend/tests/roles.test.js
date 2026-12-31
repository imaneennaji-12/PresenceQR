import { describe, it, expect, vi, afterAll } from "vitest";
import { exigerRole } from "../src/middlewares/role.middleware.js";
import { exigerConnexion } from "../src/middlewares/auth.middleware.js";
import { pool } from "./setup/data.js";

afterAll(() => pool.end());

function appeler(middleware, user) {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  const next = vi.fn();
  middleware({ user }, res, next);
  return { res, next };
}

describe("Rôles", () => {
  const admin = exigerRole("administrateur");

  it("laisse passer l'administrateur", () => {
    expect(appeler(admin, { role: "administrateur" }).next).toHaveBeenCalled();
  });

  it.each(["etudiant", "enseignant"])("refuse le rôle %s", (role) => {
    const { res, next } = appeler(admin, { role });
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("bloque tant que le mot de passe initial n'est pas changé", () => {
    const { res } = appeler(exigerConnexion[1], { doit_changer_mot_de_passe: true });
    expect(res.status).toHaveBeenCalledWith(403);
  });
});
