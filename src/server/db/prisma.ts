import "server-only";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import ws from "ws";
import { PrismaClient } from "@/generated/prisma/client";

// Neon's recommended WebSocket client on Node (the built-in one drops connections more easily).
neonConfig.webSocketConstructor = ws;

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL manquant (voir .env.example)");
  return new PrismaClient({
    adapter: new PrismaNeon({
      connectionString,
      // Drop idle sockets before Neon closes them (or the compute suspends), so a request
      // after a quiet period opens a fresh connection instead of reusing a dead one.
      idleTimeoutMillis: 20_000,
      // Leaves time to wake a suspended compute.
      connectionTimeoutMillis: 15_000,
    }),
    // A cold Neon compute plus the WebSocket handshake can exceed the 2 s default.
    transactionOptions: { maxWait: 5000, timeout: 10000 },
  });
}

export const prisma: PrismaClient = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
