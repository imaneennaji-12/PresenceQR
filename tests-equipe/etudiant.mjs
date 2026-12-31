import { createHash } from "node:crypto";
import * as o from "./outils.mjs";
const { verifier, client } = o;
import { securiteConnexion, securiteServeur, blocageConnexion } from "./commun.mjs";
const h = (v) => createHash("sha256").update(v).digest("hex");

export default async function () {
  o.titre("Étudiant et pointage (feature/etudiant)");
  const dir = o.extraire("origin/feature/etudiant", "backend");
  o.installer(dir);
  const { db, env } = await o.preparerBase(dir, "etudiant");
  const stop = await o.demarrer(dir, env, 4102);
  try {
    await securiteConnexion({ port: 4102, db, nom: "etu1", route: "/etudiant/profil" });
    await securiteServeur(4102);
    const seance = async (groupe, statut, code, expire = "5 minutes", debut = "-5 minutes") => {
      const { rows } = await db.query("INSERT INTO seances(id_module,id_groupe,id_enseignant,nom_session,date_heure_debut,date_heure_fin,statut) VALUES(1,$1,2,'S',now()+$2::interval,now()+interval '1 hour',$3) RETURNING id_session AS id", [groupe, debut, statut]);
      await db.query("INSERT INTO seance_secrets(id_session,jeton_qr_hash,code_court_hash,date_expiration) VALUES($1,$2,$3,now()+$4::interval)", [rows[0].id, h("jeton-" + code), h(code), expire]);
      return Number(rows[0].id);
    };
    const bonne = await seance(1, "ouverte", "AAAAA1"), autre = await seance(2, "ouverte", "BBBBB2"), expiree = await seance(1, "ouverte", "CCCCC3", "-1 second");
    const brouillon = await seance(1, "brouillon", "DDDDD4"), close = await seance(1, "cloturee", "EEEEE5");
    await seance(1, "ouverte", "FFFFF6", "5 minutes", "-30 minutes");
    const anon = client(4102), e1 = await client(4102).login("etu1"), e2 = await client(4102).login("etu2"), p = await client(4102).login("prof1");
    const pointer = (idSession, code, plus = {}) => e1("POST", "/etudiant/pointage", { idSession, jeton: "jeton-" + code, ...plus });
    const attendu = async (nom, promesse, code) => { const r = await promesse; verifier(nom, r.s === code, "statut " + r.s); return r; };

    await attendu("non connecté refusé", anon("GET", "/etudiant/profil"), 401);
    await attendu("enseignant refusé sur l'espace étudiant", p("GET", "/etudiant/profil"), 403);
    await attendu("faux jeton refusé", pointer(bonne, "XXXXX0"), 403);
    await attendu("séance d'un autre groupe refusée", pointer(autre, "BBBBB2"), 403);
    await attendu("QR expiré refusé", pointer(expiree, "CCCCC3"), 403);
    await attendu("séance pas encore ouverte refusée", pointer(brouillon, "DDDDD4"), 404);
    await attendu("séance clôturée refusée", pointer(close, "EEEEE5"), 409);
    const r = await attendu("pointage valide accepté", pointer(bonne, "AAAAA1", { id_etudiant: 5, heure: "2020-01-01" }), 201);
    const l = (await db.query("SELECT id_etudiant, date_heure_pointage > now() - interval '1 minute' AS recente FROM presences")).rows;
    verifier("l'étudiant et l'heure sont fixés par le serveur", l.length === 1 && l[0].id_etudiant === "4" && l[0].recente);
    await attendu("double pointage refusé", pointer(bonne, "AAAAA1"), 409);
    const t = await e1("POST", "/etudiant/pointage", { codeCourt: "FFFFF6" });
    verifier("arrivée tardive notée « retard »", t.json.presence?.statut === "retard", "statut " + t.s);
    await attendu("présence d'un autre étudiant invisible", e2("GET", `/etudiant/presences/${r.json.presence?.id}`), 404);
    const j = await attendu("justification d'une absence", e1("POST", "/etudiant/justifications", { idSession: close, motif: "Certificat médical" }), 201);
    await attendu("justification d'un autre étudiant invisible", e2("GET", `/etudiant/justifications/${j.json.justification?.id}`), 404);
    await attendu("justification d'un autre groupe refusée", e1("POST", "/etudiant/justifications", { idSession: autre, motif: "Certificat médical" }), 403);
    const d = await e1("GET", `/etudiant/pointage/${bonne}`);
    verifier("les secrets du QR ne sont pas envoyés à l'étudiant", d.s === 200 && !/hash|jeton_qr|code_court/i.test(d.texte), "statut " + d.s);
    await attendu("justification en double refusée", e1("POST", "/etudiant/justifications", { idSession: close, motif: "Certificat médical" }), 409);
    await attendu("justification au motif trop long refusée", e1("POST", "/etudiant/justifications", { idSession: close, motif: "a".repeat(1500) }), 400);
    await attendu("injection SQL dans l'adresse refusée", e1("GET", "/etudiant/pointage/1%20OR%201=1"), 404);
    await attendu("injection SQL dans le code court refusée", e1("POST", "/etudiant/pointage", { codeCourt: "' OR 1=1 --" }), 400);
    const vide = await e1("POST", "/etudiant/pointage");
    verifier("demande vide refusée proprement", o.refusePropre(vide), "statut " + vide.s);
    await attendu("envoi par formulaire (depuis un autre site) refusé", e1("POST", "/etudiant/pointage", "codeCourt=AAAAA1", { "content-type": "application/x-www-form-urlencoded" }), 400);
    const h2 = await e2("GET", "/etudiant/historique");
    verifier("l'historique ne montre que son groupe", h2.s === 200 && !(h2.json.historique || []).some((l) => Number(l.idSession) === close), "statut " + h2.s);
    const rapide = await seance(1, "ouverte", "ABCDE7");
    const essais = await Promise.all(Array.from({ length: 5 }, () => pointer(rapide, "ABCDE7")));
    verifier("5 pointages en même temps : une seule présence", essais.filter((x) => x.s === 201).length === 1, essais.map((x) => x.s).join(","));

    let n = 0, x;
    do { x = await e2("POST", "/etudiant/code-court/verifier", { codeCourt: "000000" }); n++; } while (x.s !== 429 && n < 30);
    verifier("blocage après 10 codes faux", x.s === 429 && n === 11, `bloqué après ${n - 1}`);
    verifier("requête mal écrite sans détails du code", o.sansTrace(await e1("POST", "/etudiant/pointage", "{mal")), "le code est affiché");
    await blocageConnexion(4102);
  } finally { stop(); await db.end(); }
}
