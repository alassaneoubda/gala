import "server-only";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL manquant (voir .env.example)");
  return new PrismaClient({
    adapter: new PrismaNeon({ connectionString }),
    // A cold Neon compute plus the WebSocket handshake can exceed the 2 s default.
    transactionOptions: { maxWait: 5000, timeout: 10000 },
  });
}

export const prisma: PrismaClient = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
