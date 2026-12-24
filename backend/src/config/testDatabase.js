import pool from "./database.js";

try {
  const result = await pool.query("SELECT NOW()");

  console.log("Connexion PostgreSQL réussie !");
  console.log("Heure du serveur :", result.rows[0].now);
} catch (error) {
  console.error("Erreur de connexion :", error.message);
} finally {
  await pool.end();
}
