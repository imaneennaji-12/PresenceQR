import { execFileSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as o from "./outils.mjs";
const { verifier } = o;

export default async function () {
  o.titre("Module IA (feature/module-ia)");
  const dir = o.extraire("origin/feature/module-ia", "ml");
  let ok = true;
  try { execFileSync(process.execPath, ["--test"], { cwd: dir, stdio: "pipe" }); } catch { ok = false; }
  verifier("les tests du module passent", ok);
  const { featuresFromEntities: f } = await import(pathToFileURL(path.join(dir, "src", "features.js")));
  const seances = (statut) => [1, 2, 3].map((i) => ({ id_session: i, id_groupe: 1, statut, date_heure_debut: `2026-12-0${i}T08:30` }));
  const cible = { id_groupe: 1, date_heure_debut: "2026-12-10T08:30" };
  const reference = JSON.stringify(f(seances("CLOTUREE"), [], 7, cible));
  let pareil = false;
  try { pareil = JSON.stringify(f(seances("cloturee"), [], 7, cible)) === reference; } catch { /* erreur */ }
  verifier("accepte le statut « cloturee » de la base", pareil, "aucune séance trouvée");
  let date = true;
  try { f(seances("CLOTUREE"), [], 7, { ...cible, date_heure_debut: new Date() }); } catch { date = false; }
  verifier("accepte les dates lues dans la base", date, "le calcul s'arrête");
}
