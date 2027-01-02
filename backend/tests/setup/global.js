import { readFile, readdir } from "node:fs/promises";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ quiet: true });

// Attention : cette base est effacée et recréée à chaque npm test
// Base réservée exclusivement aux tests
const TEST_DB = "presenceqr_test";

if (TEST_DB !== "presenceqr_test") {
  throw new Error(`Sécurité : suppression de la base "${TEST_DB}" interdite.`);
}

const config = (database) => ({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database,
});

export default async function rebuildTestDb() {
  const admin = new pg.Client(config("postgres"));
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${TEST_DB} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${TEST_DB}`);
  await admin.end();

  const db = new pg.Client(config(TEST_DB));
  await db.connect();
  const dir = new URL("../../database/migrations/", import.meta.url);
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    await db.query(await readFile(new URL(file, dir), "utf8"));
  }
  await db.end();
}
