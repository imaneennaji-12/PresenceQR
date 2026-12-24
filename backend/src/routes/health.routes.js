import { Router } from "express";

const router = Router();

router.get("/", (req, res) => {
  res.json({
    success: true,
    message: "PresenceQR API fonctionne correctement",
  });
});

export default router;
