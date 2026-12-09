"use server";

import { clientIp, clientIpHash } from "@/server/security/request";
import { verifyTurnstile } from "@/server/security/turnstile";
import { ensureVisitorToken } from "@/server/security/visitor";
import { firstError, reviewSchema } from "@/server/validation";
import { postReview, type PublicReview } from "@/server/services/reviews";

export type PostReviewState = { ok: true; review: PublicReview } | { ok: false; error: string };

export async function publishReview(input: { content: string; website: string; turnstile: string }): Promise<PostReviewState> {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  if (parsed.data.website) return { ok: false, error: "Impossible de publier cet avis." };

  const [ip, ipHash, token] = await Promise.all([clientIp(), clientIpHash(), ensureVisitorToken()]);
  if (!(await verifyTurnstile(parsed.data.turnstile, ip))) {
    return { ok: false, error: "La vérification anti-robot a échoué. Réessaie." };
  }
  return postReview(parsed.data.content, token, ipHash);
}
