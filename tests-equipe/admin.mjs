import * as o from "./outils.mjs";
const { verifier, client, refusePropre } = o;
import { securiteConnexion, securiteServeur, blocageConnexion } from "./commun.mjs";

export default async function () {
  o.titre("Administrateur (feature/admin)");
  const dir = o.extraire("origin/feature/admin", "backend");
  o.installer(dir);
  const { db, env } = await o.preparerBase(dir, "admin");
  const stop = await o.demarrer(dir, env, 4101);
  try {
    await securiteConnexion({ port: 4101, db, nom: "admin", route: "/admin/profil" });
    await securiteServeur(4101);
    const anon = client(4101), a = await client(4101).login("admin"), e = await client(4101).login("etu1"), p = await client(4101).login("prof1");
    const routes = [["GET","/tableau-de-bord"],["GET","/utilisateurs"],["POST","/utilisateurs"],["PATCH","/utilisateurs/1"],["POST","/utilisateurs/1/reinitialiser"],["POST","/import"],["GET","/modules"],["POST","/modules"],["PUT","/modules/1"],["DELETE","/modules/1"],["GET","/groupes"],["POST","/groupes"],["PUT","/groupes/1"],["GET","/rapports"],["GET","/profil"],["PATCH","/profil"],["GET","/notifications"],["GET","/campus"],["PUT","/campus"]];
    for (const [qui, c, code] of [["non connecté", anon, 401], ["étudiant", e, 403], ["enseignant", p, 403]]) {
      const mauvaises = [];
      for (const [m, r] of routes) if ((await c(m, "/admin" + r)).s !== code) mauvaises.push(m + r);
      verifier(`${qui} refusé sur les ${routes.length} routes`, !mauvaises.length, mauvaises.join(" "));
    }
    const liste = await a("GET", "/admin/utilisateurs");
    verifier("la liste des utilisateurs ne contient pas les empreintes", liste.s === 200 && !liste.texte.includes("$2"), "statut " + liste.s);
    const nouveau = await a("POST", "/admin/utilisateurs", { nom: "Nouveau", email: "nouveau@essai.ma", role: "etudiant", groupe: "G1" });
    verifier("création d'un étudiant", nouveau.s === 201, "statut " + nouveau.s);
    verifier("même e-mail en majuscules refusé", (await a("POST", "/admin/utilisateurs", { nom: "B", email: "NOUVEAU@ESSAI.ma", role: "etudiant", groupe: "G1" })).s === 400);
    verifier("un administrateur ne peut pas se désactiver", (await a("PATCH", "/admin/utilisateurs/1", { actif: false })).s === 400);
    await a("PATCH", "/admin/utilisateurs/3", { actif: false });
    const p2 = await client(4101).login("prof2");
    verifier("un compte désactivé ne peut plus se connecter", !p2.connecte);
    await a("POST", "/admin/utilisateurs/4/reinitialiser");
    verifier("réinitialiser un mot de passe déconnecte la personne", (await e("GET", "/auth/moi")).s === 401);
    const cree = (await db.query("SELECT mot_de_passe_hash AS h, doit_changer_mot_de_passe AS d FROM utilisateurs WHERE email = 'nouveau@essai.ma'")).rows[0];
    verifier("nouveau compte : mot de passe haché", !!cree && cree.h.startsWith("$2"));
    verifier("nouveau compte : changement du mot de passe obligatoire", !!cree && cree.d === true);
    const second = await a("POST", "/admin/utilisateurs", { nom: "Second", email: "second@essai.ma", role: "etudiant", groupe: "G1" });
    verifier("mots de passe provisoires longs et différents", nouveau.json.motDePasse?.length >= 8 && nouveau.json.motDePasse !== second.json.motDePasse);
    verifier("rôle inventé refusé", refusePropre(await a("POST", "/admin/utilisateurs", { nom: "X", email: "x@essai.ma", role: "superadmin" })));
    verifier("e-mail invalide refusé", refusePropre(await a("POST", "/admin/utilisateurs", { nom: "X", email: "pas-un-email", role: "enseignant" })));
    await a("POST", "/admin/utilisateurs", { nom: "'); DROP TABLE utilisateurs; --", email: "sql@essai.ma", role: "enseignant" });
    verifier("injection SQL dans un nom sans effet", (await db.query("SELECT count(*) AS n FROM utilisateurs")).rows[0].n > 0);
    await a("PATCH", "/admin/profil", { nom: "admin", email: "admin@essai.ma", role: "etudiant" });
    verifier("le rôle ne se change pas par le profil", (await db.query("SELECT role FROM utilisateurs WHERE id_utilisateur = 1")).rows[0].role === "administrateur");

    const audit = async () => Number((await db.query("SELECT count(*) AS n FROM journal_audit")).rows[0].n);
    verifier("les actions sur les comptes vont dans le journal d'audit", (await audit()) > 0);
    let avant = await audit();
    await a("POST", "/admin/modules", { intitule: "M3" });
    verifier("la création d'un module va dans le journal d'audit", (await audit()) > avant);
    avant = await audit();
    await a("POST", "/admin/groupes", { nom: "G3" });
    verifier("la création d'un groupe va dans le journal d'audit", (await audit()) > avant);
    for (const [m, r] of [["POST","/utilisateurs"],["POST","/modules"],["POST","/groupes"],["PATCH","/profil"],["PUT","/campus"]]) {
      const x = await a(m, "/admin" + r);
      verifier(`demande vide refusée proprement : ${m} ${r}`, refusePropre(x), "statut " + x.s);
    }
    const g = await a("DELETE", "/admin/modules/99999999999999999999");
    verifier("numéro trop grand refusé proprement", refusePropre(g), "statut " + g.s);
    verifier("requête mal écrite sans détails du code", o.sansTrace(await a("POST", "/admin/modules", "{mal")), "le code est affiché");
    const m = await a("PATCH", "/admin/profil", { nom: "admin", email: "autre@essai.ma" });
    verifier("changer l'e-mail demande le mot de passe", m.s >= 400, "accepté sans mot de passe");
    await blocageConnexion(4101);
  } finally { stop(); await db.end(); }
}
