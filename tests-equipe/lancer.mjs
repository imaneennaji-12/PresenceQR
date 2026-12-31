import { writeFileSync } from "node:fs";
import path from "node:path";
import * as o from "./outils.mjs";
import admin from "./admin.mjs";
import etudiant from "./etudiant.mjs";
import seances from "./seances.mjs";
import ia from "./ia.mjs";
import depot from "./depot.mjs";

const parties = { admin, etudiant, seances, ia, depot };
const choix = process.argv[2];
if (!parties[choix]) {
  console.log("Choisissez une partie : node tests-equipe/lancer.mjs admin | etudiant | seances | ia | depot");
  process.exit(1);
}
console.log("Récupération de la dernière version sur GitHub...");
o.git("fetch", "--quiet", "origin", "+refs/heads/*:refs/remotes/origin/*");
try { await parties[choix](); }
catch (e) { o.note("cette partie n'a pas pu être testée", "ECHEC", String(e.message).split("\n")[0]); }

const n = (etat) => o.resultats.filter((r) => r.etat === etat).length;
const bilan = `${n("OK")} réussis, ${n("ECHEC")} échecs, ${n("IGNORE")} non testés`;
console.log(`\nBILAN : ${bilan}`);

const branche = { admin: "feature/admin", etudiant: "feature/etudiant", seances: "develop", ia: "feature/module-ia", depot: "develop" }[choix];
const lignes = o.resultats.map((r) => `| ${r.partie} | ${r.nom} | ${{ OK: "✅", ECHEC: "❌", IGNORE: "non testé" }[r.etat]} | ${r.detail} |`);
const fichier = `resultats-${choix}.md`;
writeFileSync(path.join(o.racine, "tests-equipe", fichier),
  `# Résultats : ${choix}\n\nDate : ${new Date().toLocaleString("fr-FR")}, branche ${branche} (${o.git("rev-parse", "--short", "origin/" + branche)})\n\n**${bilan}**\n\n| Partie | Vérification | Résultat | Détail |\n|---|---|---|---|\n${lignes.join("\n")}\n`);
console.log(`Détails enregistrés dans tests-equipe/${fichier}`);
