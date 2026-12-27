import * as o from "./outils.mjs";
const { verifier, client, MDP } = o;

// Contrôles identiques pour toutes les parties qui ont la connexion
export async function securiteConnexion({ port, db, nom, route }) {
  const identifiants = { email: nom + "@essai.ma", motDePasse: MDP };
  const anon = client(port), a = client(port);
  const r = await a("POST", "/auth/login", identifiants);
  const brut = r.h.get("set-cookie") || "";
  verifier("cookie illisible par un script (HttpOnly)", /HttpOnly/i.test(brut), "statut " + r.s);
  verifier("cookie non envoyé par un autre site (SameSite)", /SameSite=(Lax|Strict)/i.test(brut));
  const cookie = a.cookie();
  verifier("cookie falsifié refusé", (await anon("GET", route, undefined, { cookie: cookie.slice(0, -3) + "xyz" })).s === 401);
  verifier("injection SQL à la connexion refusée", (await anon("POST", "/auth/login", { email: "' OR 1=1 --", motDePasse: "x" })).s >= 400);
  await db.query("UPDATE utilisateurs SET doit_changer_mot_de_passe = TRUE WHERE nom = $1", [nom]);
  verifier("mot de passe initial : accès bloqué tant qu'il n'est pas changé", (await a("GET", route)).s === 403);
  await db.query("UPDATE utilisateurs SET doit_changer_mot_de_passe = FALSE WHERE nom = $1", [nom]);
  await db.query("UPDATE utilisateurs SET est_actif = FALSE WHERE nom = $1", [nom]);
  verifier("compte désactivé : la session ouverte est coupée", (await a("GET", route)).s === 401);
  await db.query("UPDATE utilisateurs SET est_actif = TRUE WHERE nom = $1", [nom]);
  const b = await client(port).login(nom), ancien = b.cookie();
  await b("POST", "/auth/logout");
  verifier("après déconnexion, l'ancien cookie ne sert plus", (await anon("GET", route, undefined, { cookie: ancien })).s === 401);
}

export async function securiteServeur(port) {
  const c = client(port);
  const r = await c("GET", "/health", undefined, { origin: "http://pirate.example" });
  const cors = r.h.get("access-control-allow-origin");
  verifier("un autre site ne peut pas lire les réponses (CORS)", cors !== "*" && cors !== "http://pirate.example", "autorisé pour " + cors);
  verifier("le serveur n'annonce pas Express", !r.h.get("x-powered-by"));
  const gros = await c("POST", "/auth/login", { email: "a@b.ma", motDePasse: "a".repeat(200000) });
  verifier("envoi énorme refusé proprement", o.refusePropre(gros), o.sansTrace(gros) ? "statut " + gros.s : "détails du code affichés");
}

// À lancer en dernier : il bloque les connexions pendant 15 minutes sur ce serveur d'essai
export async function blocageConnexion(port) {
  const c = client(port);
  let s = 0, n = 0;
  while (s !== 429 && n < 15) { s = (await c("POST", "/auth/login", { email: "admin@essai.ma", motDePasse: "faux" })).s; n++; }
  verifier("blocage après trop de mots de passe faux", s === 429 && n <= 11, "jamais bloqué ou trop tard");
}
