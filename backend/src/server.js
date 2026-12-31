import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import healthRoutes from "./routes/health.routes.js";
import seancesRoutes from "./routes/seances.routes.js";
import brancherAuth from "./auth/auth.setup.js";
import adminRoutes from "./interfaces/admin/admin.routes.js";
import etudiantRoutes from "./interfaces/etudiant/etudiant.routes.js";

dotenv.config();

const app = express();
app.disable("x-powered-by"); // ne pas annoncer Express
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: process.env.URL_APP || "http://localhost:5173",
    credentials: true,
  }),
);

brancherAuth(app); // ajoute le login (et la lecture du JSON)

// Enregistrement des routes
app.use("/api/health", healthRoutes);
app.use("/api/seances", seancesRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/etudiant", etudiantRoutes);

// Gestionnaire d'erreurs global
app.use((err, req, res, next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "JSON invalide." });
  }

  if (err?.type === "entity.too.large") {
    return res.status(413).json({ message: "Requête trop volumineuse." });
  }

  const statut =
    Number.isInteger(err?.status) && err.status >= 400 && err.status < 500
      ? err.status
      : 500;

  if (statut === 500) console.error(err);

  res.status(statut).json({
    message: statut === 500 ? "Erreur interne" : "Demande invalide",
  });
});

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
