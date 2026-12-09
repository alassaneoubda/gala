// Smoke test: Prisma + Neon adapter, transaction and the one-vote-per-phone constraint.
// Usage: npx tsx --env-file=.env.local scripts/db-smoke.mts
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }),
  transactionOptions: { maxWait: 5000, timeout: 10000 },
});
const phoneHash = `smoke-${Date.now()}`;

try {
  const first = await prisma.$transaction(async (tx) =>
    tx.vote.create({ data: { participant: 1, method: "WHATSAPP", phoneHash } }),
  );
  console.log("vote 1 ok", first.id);
  try {
    await prisma.vote.create({ data: { participant: 2, method: "WHATSAPP", phoneHash } });
    console.log("Ã‰CHEC : le doublon a Ã©tÃ© acceptÃ©");
    process.exitCode = 1;
  } catch (e) {
    console.log("doublon refusÃ© :", (e as { code?: string }).code);
  }
} finally {
  await prisma.vote.deleteMany({ where: { phoneHash } });
  await prisma.$disconnect();
}
