// Applies pending Prisma migrations through Neon's HTTPS driver.
// Use it when port 5432 is blocked (some ISP / office networks); otherwise prefer `npm run db:deploy`.
// Usage: node --env-file=.env.local scripts/migrate-http.mjs
import { createHash, randomUUID } from "node:crypto";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL manquant");
  process.exit(1);
}
const sql = neon(url);
const dir = "prisma/migrations";

await sql.query(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
  "id" VARCHAR(36) PRIMARY KEY NOT NULL,
  "checksum" VARCHAR(64) NOT NULL,
  "finished_at" TIMESTAMPTZ,
  "migration_name" VARCHAR(255) NOT NULL,
  "logs" TEXT,
  "rolled_back_at" TIMESTAMPTZ,
  "started_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "applied_steps_count" INTEGER NOT NULL DEFAULT 0
)`);

const applied = new Set(
  (await sql.query(`SELECT migration_name FROM "_prisma_migrations" WHERE rolled_back_at IS NULL AND finished_at IS NOT NULL`)).map(
    (r) => r.migration_name,
  ),
);

const pending = readdirSync(dir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, "migration.sql")))
  .map((d) => d.name)
  .sort()
  .filter((name) => !applied.has(name));

if (pending.length === 0) {
  console.log("Aucune migration en attente.");
  process.exit(0);
}

for (const name of pending) {
  const raw = readFileSync(join(dir, name, "migration.sql"));
  const checksum = createHash("sha256").update(raw).digest("hex");
  const statements = raw
    .toString("utf8")
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
    .filter(Boolean);

  await sql.transaction([
    ...statements.map((s) => sql.query(s)),
    sql.query(
      `INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, applied_steps_count) VALUES ($1, $2, now(), $3, 1)`,
      [randomUUID(), checksum, name],
    ),
  ]);
  console.log(`✔ ${name} (${statements.length} instructions)`);
}
