"use server";

import { clientIp, clientIpHash } from "@/server/security/request";
import { rateLimit, retryMessage } from "@/server/security/rate-limit";
import { verifyTurnstile } from "@/server/security/turnstile";
import { ensureVisitorToken } from "@/server/security/visitor";
import { codeVoteSchema, firstError, whatsappVoteSchema } from "@/server/validation";
import { createWhatsappIntent, VOTE_ERROR_MESSAGES, voteWithCode } from "@/server/services/votes";
import { sha256 } from "@/server/security/crypto";
import { withServerErrors } from "@/server/action-errors";

export type StartWhatsappResult =
  | { ok: true; intentId: string; participant: number; message: string; waLink: string; expiresAt: string }
  | { ok: false; error: string; field?: "participant" | "turnstile" };

export type CodeVoteResult =
  | { ok: true; participant: number }
  | { ok: false; error: string; field?: "participant" | "code" | "turnstile" };

const TURNSTILE_ERROR = "La vérification anti-robot a échoué. Réessaie.";
// The whole venue may share one Wi-Fi IP: keep the per-IP ceiling well above 200 voters.
const IP_LIMIT = 400;

async function guard(scope: string, turnstile: string, perVisitor: number): Promise<{ ok: true; token: string } | { ok: false; error: string; field?: "turnstile" }> {
  const [ip, ipHash, token] = await Promise.all([clientIp(), clientIpHash(), ensureVisitorToken()]);
  const visitorKey = `${scope}:v:${sha256(token).slice(0, 32)}`;
  const [byVisitor, byIp] = await Promise.all([rateLimit(visitorKey, perVisitor, 600), rateLimit(`${scope}:ip:${ipHash}`, IP_LIMIT, 600)]);
  if (!byVisitor.ok) return { ok: false, error: retryMessage(byVisitor.retryAfterSeconds) };
  if (!byIp.ok) return { ok: false, error: retryMessage(byIp.retryAfterSeconds) };
  if (!(await verifyTurnstile(turnstile, ip))) return { ok: false, error: TURNSTILE_ERROR, field: "turnstile" };
  return { ok: true, token };
}

async function startWhatsappVoteUnsafe(input: { participant: string; turnstile: string }): Promise<StartWhatsappResult> {
  const parsed = whatsappVoteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error), field: "participant" };

  const checked = await guard("vote-intent", parsed.data.turnstile, 10);
  if (!checked.ok) return checked;

  const result = await createWhatsappIntent(parsed.data.participant, checked.token);
  if (!result.ok) {
    return { ok: false, error: VOTE_ERROR_MESSAGES[result.error], field: result.error === "participant" ? "participant" : undefined };
  }
  return {
    ok: true,
    intentId: result.intentId,
    participant: result.participant,
    message: result.message,
    waLink: result.waLink,
    expiresAt: result.expiresAt,
  };
}

async function voteByCodeUnsafe(input: { participant: string; code: string; turnstile: string }): Promise<CodeVoteResult> {
  const parsed = codeVoteSchema.safeParse(input);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0] === "code" ? "code" : "participant";
    return { ok: false, error: firstError(parsed.error), field };
  }

  const checked = await guard("vote-code", parsed.data.turnstile, 10);
  if (!checked.ok) return checked;

  const result = await voteWithCode(parsed.data.participant, parsed.data.code);
  if (!result.ok) {
    const field = result.error === "participant" ? "participant" : result.error === "invalid_code" || result.error === "used_code" ? "code" : undefined;
    return { ok: false, error: VOTE_ERROR_MESSAGES[result.error], field };
  }
  return { ok: true, participant: result.participant };
}

export async function startWhatsappVote(input: { participant: string; turnstile: string }): Promise<StartWhatsappResult> {
  return withServerErrors<StartWhatsappResult>(() => startWhatsappVoteUnsafe(input), (error) => ({ ok: false, error }));
}

export async function voteByCode(input: { participant: string; code: string; turnstile: string }): Promise<CodeVoteResult> {
  return withServerErrors<CodeVoteResult>(() => voteByCodeUnsafe(input), (error) => ({ ok: false, error }));
}