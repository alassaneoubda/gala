import "server-only";
import type { EventSettings, IntentStatus, VoteMethod } from "@/generated/prisma/client";
import { formatParticipant, formatVoterCode } from "@/lib/format";
import { prisma } from "@/server/db/prisma";
import { hmac, normalizeReadableCode, readableCode, sha256 } from "@/server/security/crypto";
import { getSettings } from "@/server/services/settings";

const INTENT_TTL_MINUTES = 15;
const REFERENCE_LENGTH = 6;
const CODE_LENGTH = 8;

export type VoteError =
  | "closed"
  | "mode"
  | "participant"
  | "not_configured"
  | "invalid_code"
  | "used_code"
  | "already_voted";

export const VOTE_ERROR_MESSAGES: Record<VoteError, string> = {
  closed: "Le vote n'est pas ouvert pour le moment.",
  mode: "Ce mode de vote n'est pas activé.",
  participant: "Ce numéro de participant n'existe pas.",
  not_configured: "Le vote par WhatsApp n'est pas encore configuré. Préviens un organisateur.",
  invalid_code: "Ce code n'est pas valide. Vérifie les 8 caractères.",
  used_code: "Ce code a déjà servi à voter.",
  already_voted: "Ce numéro WhatsApp a déjà voté.",
};

function allows(settings: EventSettings, method: VoteMethod): boolean {
  return settings.voteMode === "BOTH" || settings.voteMode === method;
}

function checkParticipant(settings: EventSettings, participant: number): VoteError | null {
  if (!settings.voteOpen) return "closed";
  if (!Number.isInteger(participant) || participant < 1 || participant > settings.maxParticipants) return "participant";
  return null;
}

export function phoneHash(waId: string): string {
  return hmac("phone", waId.replace(/\D/g, ""));
}

export function clientTokenHash(token: string): string {
  return sha256(`intent:${token}`);
}

// ─── WhatsApp: intent → message → webhook confirmation ───────────────────

export type IntentCreated = {
  ok: true;
  intentId: string;
  reference: string;
  participant: number;
  message: string;
  waLink: string;
  expiresAt: string;
};

export function voteMessage(participant: number, reference: string): string {
  return `VOTE ${formatParticipant(participant)} · réf ${reference}`;
}

export async function createWhatsappIntent(
  participant: number,
  clientToken: string,
): Promise<IntentCreated | { ok: false; error: VoteError }> {
  const settings = await getSettings();
  const invalid = checkParticipant(settings, participant);
  if (invalid) return { ok: false, error: invalid };
  if (!allows(settings, "WHATSAPP")) return { ok: false, error: "mode" };
  const number = settings.galaWhatsappNumber.replace(/\D/g, "");
  if (!number) return { ok: false, error: "not_configured" };

  const expiresAt = new Date(Date.now() + INTENT_TTL_MINUTES * 60_000);
  for (let attempt = 0; attempt < 5; attempt++) {
    const reference = readableCode(REFERENCE_LENGTH);
    try {
      const intent = await prisma.voteIntent.create({
        data: { reference, participant, clientTokenHash: clientTokenHash(clientToken), expiresAt },
        select: { id: true },
      });
      const message = voteMessage(participant, reference);
      return {
        ok: true,
        intentId: intent.id,
        reference,
        participant,
        message,
        waLink: `https://wa.me/${number}?text=${encodeURIComponent(message)}`,
        expiresAt: expiresAt.toISOString(),
      };
    } catch (error) {
      if ((error as { code?: string }).code !== "P2002") throw error;
    }
  }
  throw new Error("Impossible de générer une référence de vote unique");
}

/** Reads the reference out of the message, whether the voter kept the prefilled text or typed it. */
export function parseReference(text: string): string | null {
  const tagged = text.match(/r[ée]f\.?\s*:?\s*([0-9a-z]{6})\b/i);
  if (tagged) return normalizeReadableCode(tagged[1]);
  const bare = text.trim().match(/^([0-9a-z]{6})$/i);
  return bare ? normalizeReadableCode(bare[1]) : null;
}

export type WebhookOutcome =
  | { kind: "confirmed"; participant: number }
  | { kind: "duplicate" }
  | { kind: "expired" }
  | { kind: "closed" }
  | { kind: "unknown" }
  | { kind: "already_processed" };

/**
 * Atomic: the intent is claimed with a conditional UPDATE, then the vote is inserted with
 * ON CONFLICT on the unique phone hash. Two simultaneous messages from the same phone,
 * or a webhook retried by Meta, can never produce two votes.
 */
export async function confirmFromWhatsapp(waId: string, text: string, messageId: string): Promise<WebhookOutcome> {
  const reference = parseReference(text);
  if (!reference) return { kind: "unknown" };

  const seen = await prisma.voteIntent.findUnique({ where: { waMessageId: messageId }, select: { id: true } });
  if (seen) return { kind: "already_processed" };

  const settings = await getSettings();
  const hash = phoneHash(waId);

  return prisma.$transaction(async (tx) => {
    const claimed = await tx.$queryRaw<{ id: string; participant: number }[]>`
      UPDATE "VoteIntent"
      SET "status" = 'CONFIRMED', "phoneHash" = ${hash}, "waMessageId" = ${messageId}, "resolvedAt" = now()
      WHERE "reference" = ${reference} AND "status" = 'PENDING' AND "expiresAt" > now()
      RETURNING "id", "participant"`;

    if (claimed.length === 0) {
      const intent = await tx.voteIntent.findUnique({ where: { reference }, select: { status: true, expiresAt: true } });
      if (!intent) return { kind: "unknown" } as const;
      if (intent.status === "PENDING" && intent.expiresAt <= new Date()) {
        await tx.voteIntent.update({ where: { reference }, data: { status: "EXPIRED", resolvedAt: new Date() } });
        return { kind: "expired" } as const;
      }
      if (intent.status === "EXPIRED") return { kind: "expired" } as const;
      return { kind: "already_processed" } as const;
    }

    const { id: intentId, participant } = claimed[0];
    if (!settings.voteOpen || !allows(settings, "WHATSAPP") || participant > settings.maxParticipants) {
      await tx.voteIntent.update({ where: { id: intentId }, data: { status: "REJECTED" } });
      return { kind: "closed" } as const;
    }

    const inserted = await tx.$queryRaw<{ id: string }[]>`
      INSERT INTO "Vote" ("id", "participant", "method", "phoneHash", "intentId")
      VALUES (gen_random_uuid(), ${participant}, 'WHATSAPP'::"VoteMethod", ${hash}, ${intentId}::uuid)
      ON CONFLICT ("phoneHash") DO NOTHING
      RETURNING "id"`;

    if (inserted.length === 0) {
      await tx.voteIntent.update({ where: { id: intentId }, data: { status: "DUPLICATE" } });
      return { kind: "duplicate" } as const;
    }
    return { kind: "confirmed", participant } as const;
  });
}

export function webhookReply(outcome: WebhookOutcome, siteUrl: string): string | null {
  switch (outcome.kind) {
    case "confirmed":
      return `✅ Merci ! Ton vote pour le participant ${formatParticipant(outcome.participant)} est bien enregistré.\nUn seul vote par numéro : il est définitif.`;
    case "duplicate":
      return "Ce numéro WhatsApp a déjà voté. Un seul vote par personne : ton premier vote reste valable.";
    case "expired":
      return `Cette référence a expiré (elle est valable ${INTENT_TTL_MINUTES} minutes). Recommence depuis le site : ${siteUrl}/voter`;
    case "closed":
      return "Le vote est fermé pour le moment. Ton message n'a pas été compté.";
    case "unknown":
      return `Je n'ai pas trouvé de référence de vote dans ton message. Pour voter, passe par le site : ${siteUrl}/voter`;
    case "already_processed":
      return null;
  }
}

export type IntentStatusView = { status: IntentStatus; participant: number; expiresAt: string };

/** The intent is only readable by the browser holding the matching cookie token. */
export async function getIntentStatus(intentId: string, clientToken: string): Promise<IntentStatusView | null> {
  const intent = await prisma.voteIntent.findFirst({
    where: { id: intentId, clientTokenHash: clientTokenHash(clientToken) },
    select: { status: true, participant: true, expiresAt: true },
  });
  if (!intent) return null;
  const status: IntentStatus = intent.status === "PENDING" && intent.expiresAt <= new Date() ? "EXPIRED" : intent.status;
  return { status, participant: intent.participant, expiresAt: intent.expiresAt.toISOString() };
}

// ─── Individual codes (fallback) ─────────────────────────────────────────

export function codeHash(code: string): string {
  return hmac("code", normalizeReadableCode(code));
}

export async function voteWithCode(
  participant: number,
  rawCode: string,
): Promise<{ ok: true; participant: number } | { ok: false; error: VoteError }> {
  const settings = await getSettings();
  const invalid = checkParticipant(settings, participant);
  if (invalid) return { ok: false, error: invalid };
  if (!allows(settings, "CODE")) return { ok: false, error: "mode" };

  const normalized = normalizeReadableCode(rawCode);
  if (normalized.length !== CODE_LENGTH) return { ok: false, error: "invalid_code" };
  const hash = codeHash(normalized);

  return prisma.$transaction(async (tx) => {
    const claimed = await tx.$queryRaw<{ id: string }[]>`
      UPDATE "VoterCode" SET "usedAt" = now()
      WHERE "codeHash" = ${hash} AND "usedAt" IS NULL AND "revokedAt" IS NULL
      RETURNING "id"`;

    if (claimed.length === 0) {
      const code = await tx.voterCode.findUnique({ where: { codeHash: hash }, select: { usedAt: true, revokedAt: true } });
      if (code?.usedAt) return { ok: false, error: "used_code" } as const;
      return { ok: false, error: "invalid_code" } as const;
    }

    await tx.vote.create({ data: { participant, method: "CODE", voterCodeId: claimed[0].id } });
    return { ok: true, participant } as const;
  });
}

export async function generateCodes(count: number, batch: string): Promise<string[]> {
  const codes = new Set<string>();
  while (codes.size < count) codes.add(readableCode(CODE_LENGTH));

  const created = await prisma.voterCode.createMany({
    data: [...codes].map((code) => ({ codeHash: codeHash(code), batch })),
    skipDuplicates: true,
  });
  if (created.count !== codes.size) {
    throw new Error("Collision lors de la génération des codes, réessaie.");
  }
  return [...codes].map(formatVoterCode);
}

export async function revokeUnusedCodes(batch: string): Promise<number> {
  const { count } = await prisma.voterCode.updateMany({
    where: { batch, usedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return count;
}

export async function codeBatches() {
  const rows = await prisma.$queryRaw<{ batch: string; total: number; used: number; revoked: number; createdAt: Date }[]>`
    SELECT "batch",
           COUNT(*)::int AS "total",
           COUNT("usedAt")::int AS "used",
           COUNT("revokedAt")::int AS "revoked",
           MIN("createdAt") AS "createdAt"
    FROM "VoterCode" GROUP BY "batch" ORDER BY MIN("createdAt") DESC`;
  return rows;
}

// ─── Results ─────────────────────────────────────────────────────────────

export type RankingRow = { rank: number; participant: number; votes: number; share: number };

export type VoteResults = {
  total: number;
  byMethod: { whatsapp: number; code: number };
  pendingIntents: number;
  ranking: RankingRow[];
  generatedAt: string;
};

/** Computed from the database on every call; nothing is cached or kept in memory. */
export async function getResults(): Promise<VoteResults> {
  const [grouped, byMethod, pendingIntents] = await Promise.all([
    prisma.vote.groupBy({ by: ["participant"], _count: { _all: true } }),
    prisma.vote.groupBy({ by: ["method"], _count: { _all: true } }),
    prisma.voteIntent.count({ where: { status: "PENDING", expiresAt: { gt: new Date() } } }),
  ]);

  const total = grouped.reduce((sum, g) => sum + g._count._all, 0);
  const sorted = grouped
    .map((g) => ({ participant: g.participant, votes: g._count._all }))
    .sort((a, b) => b.votes - a.votes || a.participant - b.participant);

  // Ties share the same rank (1, 2, 2, 4).
  const ranking: RankingRow[] = sorted.map((row, i) => ({
    ...row,
    rank: i > 0 && sorted[i - 1].votes === row.votes ? -1 : i + 1,
    share: total ? row.votes / total : 0,
  }));
  for (let i = 0; i < ranking.length; i++) if (ranking[i].rank === -1) ranking[i].rank = ranking[i - 1].rank;

  return {
    total,
    byMethod: {
      whatsapp: byMethod.find((m) => m.method === "WHATSAPP")?._count._all ?? 0,
      code: byMethod.find((m) => m.method === "CODE")?._count._all ?? 0,
    },
    pendingIntents,
    ranking,
    generatedAt: new Date().toISOString(),
  };
}

/** Wipes the round. The ranking is returned so the caller can keep it in the audit log. */
export async function resetVotes(): Promise<{ deletedVotes: number; ranking: RankingRow[] }> {
  const before = await getResults();
  const deletedVotes = await prisma.$transaction(async (tx) => {
    const { count } = await tx.vote.deleteMany({});
    await tx.voteIntent.deleteMany({});
    // Codes become usable again for the new round (revoked ones stay revoked).
    await tx.voterCode.updateMany({ where: { usedAt: { not: null } }, data: { usedAt: null } });
    return count;
  });
  return { deletedVotes, ranking: before.ranking };
}

export async function votesForExport() {
  return prisma.vote.findMany({
    orderBy: { createdAt: "asc" },
    select: { participant: true, method: true, createdAt: true },
  });
}
