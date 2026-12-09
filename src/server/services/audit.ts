import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/prisma";
import { clientIpHash } from "@/server/security/request";

export const AUDIT_LABELS: Record<string, string> = {
  "admin.login": "Connexion",
  "admin.login_failed": "Connexion refusée",
  "admin.logout": "Déconnexion",
  "admin.password_changed": "Mot de passe modifié",
  "settings.updated": "Réglages modifiés",
  "votes.reset": "Votes réinitialisés",
  "votes.exported": "Export CSV des votes",
  "codes.generated": "Codes générés",
  "codes.revoked": "Codes révoqués",
  "review.deleted": "Avis supprimé",
  "review.restored": "Avis rétabli",
};

type Db = Prisma.TransactionClient | typeof prisma;

export async function audit(
  adminId: string | null,
  action: keyof typeof AUDIT_LABELS,
  details?: Prisma.InputJsonValue,
  db: Db = prisma,
): Promise<void> {
  await db.auditLog.create({
    data: { adminId, action, details, ipHash: await clientIpHash() },
  });
}

export async function listAudit(limit = 100) {
  return prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    select: { id: true, action: true, details: true, createdAt: true, admin: { select: { username: true } } },
  });
}
