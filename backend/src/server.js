import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import healthRoutes from "./routes/health.routes.js";
import seancesRoutes from "./routes/seances.routes.js";
import brancherAuth from "./auth/auth.setup.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.disable("x-powered-by"); // ne pas annoncer Express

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

// Erreurs : le détail reste dans le terminal, jamais dans la réponse
app.use((err, req, res, next) => {
  console.error(err);
  const statut = err.status ?? 500;
  res.status(statut).json({ message: statut < 500 ? "Requête invalide" : "Erreur serveur" });
});

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});