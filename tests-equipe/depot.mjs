import { execSync } from "node:child_process";
import * as o from "./outils.mjs";
const { verifier, note } = o;
const BRANCHES = ["develop", "feature/login", "feature/admin", "feature/etudiant", "feature/module-ia"];

// git grep renvoie une erreur quand il ne trouve rien
function chercher(motif, ref, dossiers) {
  try { return o.git("grep", "-nIE", motif, ref, "--", ...dossiers).split("\n").map((l) => l.split(":").slice(1, 3).join(":")); }
  catch (e) { if (e.status === 1) return []; throw e; }
}

export default async function () {
  o.titre("Dépôt GitHub (toutes les branches)");
  const env = o.git("log", "--all", "--name-only", "--pretty=format:", "--", ".env", "*/.env").split("\n").filter(Boolean);
  verifier("aucun fichier .env n'a jamais été publié", !env.length, [...new Set(env)].join(" "));
  for (const b of BRANCHES) {
    const ref = "origin/" + b;
    const secrets = chercher("(DB_PASSWORD|SESSION_SECRET)=[^ $<]{4,}|(password|secret)[\"']?:[ ]*[\"'][^\"']{4,}[\"']", ref, ["backend/src", "backend/scripts", "frontend/src", "*.md", "*.example"])
      .filter((l) => !/votre|exemple|example|changez|xxx/i.test(l));
    verifier(`${b} : pas de mot de passe écrit dans le code (à vérifier à la main)`, !secrets.length, secrets.slice(0, 3).join(" "));
    const html = chercher("v-html|innerHTML|eval\\(", ref, ["frontend/src", "backend/src"]);
    verifier(`${b} : pas d'affichage dangereux (v-html, eval)`, !html.length, html.slice(0, 3).join(" "));
    const externe = chercher("(src|href)=[\"']https?://|url\\([\"']?https?://|@import [\"']https?://", ref, ["frontend/src", "frontend/index.html"]);
    verifier(`${b} : aucune ressource externe`, !externe.length, externe.slice(0, 3).join(" "));
    try {
      const dir = o.extraire(ref, "backend");
      let sortie;
      try { sortie = execSync("npm audit --json --omit=dev", { cwd: dir, encoding: "utf8", stdio: "pipe" }); }
      catch (e) { sortie = e.stdout; }
      const v = JSON.parse(sortie).metadata.vulnerabilities;
      verifier(`${b} : bibliothèques sans faille grave connue`, v.high + v.critical === 0, `${v.high} élevées, ${v.critical} critiques`);
    } catch { note(`${b} : bibliothèques`, "IGNORE", "vérification impossible"); }
  }
}
