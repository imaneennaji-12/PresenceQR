import { execFileSync, execSync, spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const git = (...a) => execFileSync("git", a, { cwd: racine, encoding: "utf8", maxBuffer: 1e8 }).trim();
export const MDP = "Essai-mdp-2026";
export const resultats = [];
let partie = "";

export function titre(t) { partie = t; console.log(`\n=== ${t} ===`); }
export function note(nom, etat, detail = "") {
  resultats.push({ partie, nom, etat, detail });
  console.log(`${{ OK: "  OK    ", ECHEC: "  ECHEC ", IGNORE: "  ---   " }[etat]}${nom}${detail ? "  (" + detail + ")" : ""}`);
}
export const verifier = (nom, condition, detail = "") => note(nom, condition ? "OK" : "ECHEC", condition ? "" : detail);

// Copie une partie d'une branche dans un dossier temporaire, sans toucher au projet
export function extraire(ref, dossier) {
  const d = mkdtempSync(path.join(tmpdir(), "pqr-"));
  execFileSync("git", ["archive", "--format=tar", "-o", path.join(d, "code.tar"), ref, dossier], { cwd: racine });
  execFileSync("tar", ["-xf", "code.tar"], { cwd: d });
  return path.join(d, dossier);
}
export const installer = (dir) => execSync("npm ci --ignore-scripts --silent --no-audit --no-fund", { cwd: dir, stdio: "pipe" });

function lireEnv() {
  const env = {};
  for (const l of readFileSync(path.join(racine, "backend", ".env"), "utf8").split(/\r?\n/)) {
    const m = l.match(/^\s*(DB_[A-Z]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

// Base jetable : seules les bases dont le nom commence par presenceqr_essai_ sont effacées
export async function preparerBase(dir, nom) {
  const e = lireEnv(), req = createRequire(path.join(dir, "package.json")), pg = req("pg");
  const conf = { host: e.DB_HOST || "localhost", port: Number(e.DB_PORT || 5432), user: e.DB_USER || "postgres", password: e.DB_PASSWORD };
  const base = "presenceqr_essai_" + nom;
  const admin = new pg.Client({ ...conf, database: "postgres" });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${base} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${base}`);
  await admin.end();
  const db = new pg.Client({ ...conf, database: base });
  await db.connect();
  const m = path.join(dir, "database", "migrations");
  for (const f of readdirSync(m).sort()) await db.query(readFileSync(path.join(m, f), "utf8"));
  let h = "x";
  try { h = await req("bcryptjs").hash(MDP, 10); } catch { /* branche sans connexion */ }
  await db.query("INSERT INTO groupes(nom_groupe) VALUES('G1'),('G2')");
  await db.query("INSERT INTO modules(nom_module) VALUES('M1'),('M2')");
  for (const [n, role, g] of [["admin", "administrateur", null], ["prof1", "enseignant", null], ["prof2", "enseignant", null], ["etu1", "etudiant", 1], ["etu2", "etudiant", 2]]) {
    await db.query("INSERT INTO utilisateurs(nom,email,mot_de_passe_hash,role,id_groupe,doit_changer_mot_de_passe) VALUES($1,$2,$3,$4,$5,false)", [n, n + "@essai.ma", h, role, g]);
  }
  await db.query("INSERT INTO enseignant_modules VALUES(2,1),(3,2)");
  const env = { DB_HOST: conf.host, DB_PORT: String(conf.port), DB_USER: conf.user, DB_PASSWORD: conf.password, DB_NAME: base };
  return { db, env };
}

export async function demarrer(dir, env, port) {
  const p = spawn(process.execPath, ["src/server.js"], {
    cwd: dir, stdio: "ignore",
    env: { ...process.env, ...env, PORT: String(port), SESSION_SECRET: "secret-reserve-aux-essais", NODE_ENV: "development" },
  });
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 200));
    try { await fetch(`http://127.0.0.1:${port}/api/health`); return () => p.kill(); } catch { /* pas encore prêt */ }
  }
  p.kill();
  throw new Error("le serveur ne démarre pas");
}

export function client(port) {
  let cookie = "";
  const f = async (methode, chemin, corps, entetes = {}) => {
    const r = await fetch(`http://127.0.0.1:${port}/api${chemin}`, {
      method: methode,
      headers: { ...(corps !== undefined && { "content-type": "application/json" }), cookie, ...entetes },
      body: corps === undefined ? undefined : typeof corps === "string" ? corps : JSON.stringify(corps),
    });
    const c = r.headers.get("set-cookie");
    if (c) cookie = c.split(";")[0];
    const texte = await r.text();
    let json = {};
    try { json = JSON.parse(texte); } catch { /* page d'erreur */ }
    return { s: r.status, json, texte, h: r.headers };
  };
  f.cookie = () => cookie;
  f.login = async (nom) => { const r = await f("POST", "/auth/login", { email: nom + "@essai.ma", motDePasse: MDP }); f.connecte = r.s === 200; return f; };
  return f;
}
export const sansTrace = (r) => !/node_modules|\bat \S+ \(|TypeError|SyntaxError/.test(r.texte);
export const refusePropre = (r) => r.s >= 400 && r.s < 500 && sansTrace(r);
