import * as o from "./outils.mjs";
const { verifier, note, client } = o;
import { securiteServeur } from "./commun.mjs";
const p2 = (n) => String(n).padStart(2, "0");
const heure = (d) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
function nouvelle() {
  const d = new Date(), date = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  return { nom: "Essai", date, debut: "00:00", fin: "23:59", id_module: 1, id_groupe: 1, maintenant: heure(d) };
}

export default async function () {
  o.titre("Séances et QR code (develop)");
  const dir = o.extraire("origin/develop", "backend");
  o.installer(dir);
  const { db, env } = await o.preparerBase(dir, "seances");
  // ID_ENSEIGNANT_TEST : le « professeur de test » provisoire présent dans le code
  const stop = await o.demarrer(dir, { ...env, ID_ENSEIGNANT_TEST: "2" }, 4103);
  try {
    const anon = client(4103), prof = await client(4103).login("prof1");
    // Sans la connexion, seul le professeur de test permet d'essayer les fonctions
    const s = await prof("POST", "/seances", nouvelle());
    verifier("le professeur crée une séance", s.s === 201, "statut " + s.s);
    const id = s.json.id;
    verifier("pas de QR code avant l'ouverture", (await prof("GET", `/seances/${id}/qr`)).s === 409);
    verifier("ouverture de la séance", (await prof("POST", `/seances/${id}/ouvrir`)).s === 200);
    verifier("impossible de l'ouvrir deux fois", (await prof("POST", `/seances/${id}/ouvrir`)).s === 409);
    const qr = await prof("GET", `/seances/${id}/qr`);
    const stocke = (await db.query("SELECT * FROM seance_secrets WHERE id_session = $1", [id])).rows[0];
    verifier("le code du QR n'est pas stocké en clair", qr.s === 200 && stocke && !JSON.stringify(stocke).includes(qr.json.code), "statut " + qr.s);
    verifier("ajout manuel d'un étudiant d'un autre groupe refusé", (await prof("POST", `/seances/${id}/presences/5`, { statut: "present" })).s === 409);
    await prof("POST", `/seances/${id}/presences/4`, { statut: "present" });
    const audit = (await db.query("SELECT count(*) AS n FROM journal_audit WHERE action = 'AJOUT_MANUEL'")).rows[0].n;
    verifier("l'ajout manuel va dans le journal d'audit", Number(audit) === 1);

    await securiteServeur(4103);
    verifier("statut de présence inventé refusé", (await prof("POST", `/seances/${id}/presences/4`, { statut: "absent-justifie" })).s === 400);
    verifier("présence en double refusée", (await prof("POST", `/seances/${id}/presences/4`, { statut: "present" })).s === 409);
    verifier("création pour un module non attribué refusée", (await prof("POST", "/seances", { ...nouvelle(), id_module: 2 })).s === 403);
    verifier("injection SQL dans le bilan refusée", (await prof("GET", "/seances/bilan?module=1%20OR%201=1&groupe=1")).s === 400);
    verifier("identifiant de séance piégé refusé", (await prof("GET", "/seances/1%20OR%201=1/presences")).s === 404);
    await prof("POST", `/seances/${id}/cloturer`);
    verifier("plus de QR code après la clôture", (await prof("GET", `/seances/${id}/qr`)).s === 409);
    verifier("une séance clôturée ne se rouvre pas", (await prof("POST", `/seances/${id}/ouvrir`)).s === 409);

    const routes = [["GET", "/seances"], ["GET", "/seances/options"], ["POST", "/seances"], ["POST", `/seances/${id}/ouvrir`], ["GET", `/seances/${id}/qr`], ["GET", `/seances/${id}/presences`], ["POST", `/seances/${id}/presences/4`], ["DELETE", `/seances/${id}/presences/4`], ["POST", `/seances/${id}/cloturer`], ["GET", "/seances/bilan?module=1&groupe=1"]];
    const ouvertes = [];
    for (const [m, r] of routes) if ((await anon(m, r, m === "POST" ? (r === "/seances" ? nouvelle() : { statut: "present" }) : undefined)).s !== 401) ouvertes.push(m + " " + r.replace("/seances", ""));
    verifier("SÉCURITÉ : une personne non connectée est refusée", !ouvertes.length, `${ouvertes.length} routes ouvertes sur ${routes.length}`);

    if (prof.connecte) {
      const autre = await client(4103).login("prof2"), etu = await client(4103).login("etu1");
      verifier("un autre professeur ne voit pas les présences", [403, 404].includes((await autre("GET", `/seances/${id}/presences`)).s));
      verifier("un étudiant ne peut pas obtenir le QR", (await etu("GET", `/seances/${id}/qr`)).s === 403);
    } else {
      note("un autre professeur / un étudiant sont refusés", "IGNORE", "la connexion n'est pas encore dans develop");
    }
    const d = await prof("POST", "/seances", { ...nouvelle(), date: "pas-une-date" });
    verifier("date invalide refusée proprement", o.refusePropre(d), "statut " + d.s);
    verifier("requête mal écrite sans détails du code", o.sansTrace(await prof("POST", "/seances", "{mal")), "le code est affiché");
  } finally { stop(); await db.end(); }
  await chaine();
}

// Réunit develop et la partie étudiant (sans rien modifier) pour essayer la fraude
async function chaine() {
  o.titre("Parties réunies : develop + étudiant");
  // Les conflits des pages (frontend) n'empêchent pas d'essayer le serveur
  let sortie = "";
  try { sortie = o.git("merge-tree", "--write-tree", "--name-only", "origin/develop", "origin/feature/etudiant"); }
  catch (e) { sortie = String(e.stdout || ""); }
  const [arbre, ...reste] = sortie.split(/\r?\n/);
  const conflits = reste.slice(0, reste.indexOf("") < 0 ? reste.length : reste.indexOf(""));
  if (!arbre || conflits.some((f) => f.startsWith("backend/"))) return note("essai des parties réunies", "IGNORE", "les branches ont un conflit");
  let dir;
  try { dir = o.extraire(arbre, "backend"); o.installer(dir); }
  catch { return note("essai des parties réunies", "IGNORE", "installation impossible"); }
  const { db, env } = await o.preparerBase(dir, "chaine");
  const stop = await o.demarrer(dir, { ...env, ID_ENSEIGNANT_TEST: "2" }, 4104);
  try {
    const prof = await client(4104).login("prof1"), etu = await client(4104).login("etu1");
    const s = await prof("POST", "/seances", nouvelle());
    await prof("POST", `/seances/${s.json.id}/ouvrir`);
    const vol = await etu("GET", `/seances/${s.json.id}/qr`);
    verifier("SÉCURITÉ : un étudiant ne peut pas obtenir le QR et le code", vol.s !== 200, "il les obtient, et peut pointer sans être en classe");
    const qr = await prof("GET", `/seances/${s.json.id}/qr`);
    const jeton = qr.json.url ? new URL(qr.json.url).searchParams.get("t") : "";
    const r = await etu("POST", "/etudiant/pointage", { idSession: Number(s.json.id), jeton });
    verifier("le QR du professeur permet à l'étudiant de pointer", r.s === 201, "statut " + r.s);
  } finally { stop(); await db.end(); }
}
