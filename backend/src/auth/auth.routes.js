import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { exigerSession } from "../middlewares/auth.middleware.js";
import * as c from "./auth.controller.js";

const limite = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { message: "Trop d’essais. Réessayez dans 15 minutes." },
});
const router = Router();
router.post("/login", limite, c.login);
router.post("/logout", c.logout);
router.get("/moi", exigerSession, c.moi);
router.post("/mot-de-passe", limite, exigerSession, c.changerMotDePasse);
export default router;
