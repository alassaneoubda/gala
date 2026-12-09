import "server-only";
import { prisma } from "@/server/db/prisma";
import { hmac } from "@/server/security/crypto";
import { rateLimit, retryMessage } from "@/server/security/rate-limit";
import { getSettings } from "@/server/services/settings";

export const REVIEW_MIN_LENGTH = 3;
export const REVIEW_MAX_LENGTH = 500;

export type PublicReview = { id: string; content: string; createdAt: string };

/**
 * Stored as plain text and always rendered as text by React, so markup is never interpreted.
 * Control characters and invisible tricks (bidi overrides, zero-width) are stripped.
 */
export function sanitizeReview(input: string): string {
  return input
    .normalize("NFC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|ci|fr|io|xyz|info|biz|link|ly)\b)/i;

export type PostReviewResult = { ok: true; review: PublicReview } | { ok: false; error: string };

export async function postReview(raw: string, authorToken: string, ipHash: string): Promise<PostReviewResult> {
  const settings = await getSettings();
  if (!settings.reviewsOpen) return { ok: false, error: "Les avis sont fermés pour le moment." };

  const content = sanitizeReview(raw);
  if (content.length < REVIEW_MIN_LENGTH) return { ok: false, error: "Ton avis est trop court." };
  if (content.length > REVIEW_MAX_LENGTH) {
    return { ok: false, error: `Ton avis dépasse ${REVIEW_MAX_LENGTH} caractères.` };
  }
  if (LINK.test(content)) return { ok: false, error: "Les liens ne sont pas autorisés dans les avis." };

  const authorHash = hmac("author", authorToken);

  const perAuthor = await rateLimit(`review:author:${authorHash}`, 1, 30);
  if (!perAuthor.ok) return { ok: false, error: `Patiente ${perAuthor.retryAfterSeconds} s avant un nouvel avis.` };
  // Many guests share the venue's Wi-Fi, so the per-IP ceiling stays generous.
  const perIp = await rateLimit(`review:ip:${ipHash}`, 40, 10 * 60);
  if (!perIp.ok) return { ok: false, error: retryMessage(perIp.retryAfterSeconds) };

  const duplicate = await prisma.review.findFirst({
    where: { authorHash, content, createdAt: { gt: new Date(Date.now() - 24 * 3600_000) } },
    select: { id: true },
  });
  if (duplicate) return { ok: false, error: "Tu as déjà publié cet avis." };

  const review = await prisma.review.create({
    data: { content, authorHash },
    select: { id: true, content: true, createdAt: true },
  });
  return { ok: true, review: { ...review, createdAt: review.createdAt.toISOString() } };
}

export async function listPublicReviews(limit = 60): Promise<PublicReview[]> {
  const rows = await prisma.review.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: { id: true, content: true, createdAt: true },
  });
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}

export async function reviewCounts() {
  const [published, deleted] = await Promise.all([
    prisma.review.count({ where: { deletedAt: null } }),
    prisma.review.count({ where: { deletedAt: { not: null } } }),
  ]);
  return { published, deleted };
}

export async function listDeletedReviews(limit = 100) {
  return prisma.review.findMany({
    where: { deletedAt: { not: null } },
    orderBy: { deletedAt: "desc" },
    take: limit,
    select: {
      id: true,
      content: true,
      createdAt: true,
      deletedAt: true,
      deleteReason: true,
      deletedBy: { select: { username: true } },
    },
  });
}

export async function softDeleteReview(id: string, adminId: string, reason: string | null) {
  const { count } = await prisma.review.updateMany({
    where: { id, deletedAt: null },
    data: { deletedAt: new Date(), deletedById: adminId, deleteReason: reason },
  });
  return count === 1;
}

export async function restoreReview(id: string) {
  const { count } = await prisma.review.updateMany({
    where: { id, deletedAt: { not: null } },
    data: { deletedAt: null, deletedById: null, deleteReason: null },
  });
  return count === 1;
}
