import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Next.js loads .env.local by itself; the Prisma CLI does not.
for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

// Migrations need a direct (non-pooled) connection on Neon.
function migrationUrl(): string {
  const direct = process.env.DATABASE_URL_UNPOOLED;
  if (direct) return direct;
  const pooled = process.env.DATABASE_URL;
  if (!pooled) throw new Error("DATABASE_URL manquant (voir .env.example)");
  return pooled.replace("-pooler.", ".");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: migrationUrl() },
});
