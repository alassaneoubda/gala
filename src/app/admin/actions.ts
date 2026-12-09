"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import {
  changePassword,
  login,
  logout,
  requireAdmin,
  UnauthorizedError,
  verifyAdminPassword,
  type AdminIdentity,
} from "@/server/services/admin-auth";
import { withServerErrors } from "@/server/action-errors";
import { audit } from "@/server/services/audit";
import { restoreReview, softDeleteReview } from "@/server/services/reviews";
import { diffSettings, saveSettings, SETTINGS_TAG } from "@/server/services/settings";
import { generateCodes, resetVotes, revokeUnusedCodes } from "@/server/services/votes";
import {
  deleteReviewSchema,
  firstError,
  generateCodesSchema,
  loginSchema,
  passwordChangeSchema,
  resetVotesSchema,
  settingsSchema,
  uuidSchema,
} from "@/server/validation";

export type ActionResult<T = undefined> = { ok: true; message?: string; data?: T } | { ok: false; error: string };

const SESSION_EXPIRED = "Ta session a expiré. Reconnecte-toi.";

/** Every admin mutation goes through here: the session is checked server-side, never trusted from the UI. */
async function asAdmin<T>(run: (admin: AdminIdentity) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  return withServerErrors<ActionResult<T>>(
    async () => {
      let admin: AdminIdentity;
      try {
        admin = await requireAdmin();
      } catch (error) {
        if (error instanceof UnauthorizedError) return { ok: false, error: SESSION_EXPIRED };
        throw error;
      }
      return run(admin);
    },
    (error) => ({ ok: false, error }),
  );
}

// ─── Session ───────────────────────────────────────────────────────────

export async function loginAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({ username: formData.get("username"), password: formData.get("password") });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const result = await withServerErrors<ActionResult>(
    () => login(parsed.data.username, parsed.data.password),
    (error) => ({ ok: false, error }),
  );
  if (!result.ok) return result;
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await withServerErrors<{ ok: boolean }>(async () => (await logout(), { ok: true }), () => ({ ok: false }));
  redirect("/admin/login");
}

export async function changePasswordAction(input: { current: string; next: string; confirm: string }): Promise<ActionResult> {
  return asAdmin(async (admin) => {
    const parsed = passwordChangeSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
    const result = await changePassword(admin, parsed.data.current, parsed.data.next);
    if (!result.ok) return result;
    return { ok: true, message: "Mot de passe modifié. Les autres appareils connectés ont été déconnectés." };
  });
}

// ─── Settings ──────────────────────────────────────────────────────────

export async function saveSettingsAction(input: unknown): Promise<ActionResult> {
  return asAdmin(async (admin) => {
    const parsed = settingsSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
    const { before, after } = await saveSettings(parsed.data);
    const changes = diffSettings(before, after);
    if (Object.keys(changes).length === 0) return { ok: true, message: "Aucun changement." };
    await audit(admin.id, "settings.updated", JSON.parse(JSON.stringify(changes)));
    updateTag(SETTINGS_TAG);
    refresh();
    return { ok: true, message: "Réglages enregistrés. Le site est à jour." };
  });
}

export async function setVoteOpenAction(open: boolean): Promise<ActionResult> {
  return asAdmin(async (admin) => {
    const { before, after } = await saveSettings({ voteOpen: open === true });
    if (before.voteOpen !== after.voteOpen) {
      await audit(admin.id, "settings.updated", { voteOpen: { from: before.voteOpen, to: after.voteOpen } });
    }
    updateTag(SETTINGS_TAG);
    refresh();
    return { ok: true, message: after.voteOpen ? "Le vote est ouvert." : "Le vote est fermé." };
  });
}

// ─── Votes ─────────────────────────────────────────────────────────────

export async function resetVotesAction(input: { confirmation: string; password: string }): Promise<ActionResult> {
  return asAdmin(async (admin) => {
    const parsed = resetVotesSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
    const check = await verifyAdminPassword(admin, parsed.data.password);
    if (!check.ok) return check;
    const { deletedVotes, ranking } = await resetVotes();
    // The final ranking is kept in the audit log so a reset never erases the result for good.
    await audit(admin.id, "votes.reset", { deletedVotes, ranking: ranking.map((r) => ({ rank: r.rank, participant: r.participant, votes: r.votes })) });
    refresh();
    return { ok: true, message: `${deletedVotes} vote${deletedVotes > 1 ? "s" : ""} supprimé${deletedVotes > 1 ? "s" : ""}. Le classement de l'ancien tour est conservé dans le journal.` };
  });
}

// ─── Codes ─────────────────────────────────────────────────────────────

export async function generateCodesAction(input: { count: string; batch: string }): Promise<ActionResult<{ batch: string; codes: string[] }>> {
  return asAdmin(async (admin) => {
    const parsed = generateCodesSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
    const codes = await generateCodes(parsed.data.count, parsed.data.batch);
    await audit(admin.id, "codes.generated", { batch: parsed.data.batch, count: codes.length });
    refresh();
    return { ok: true, data: { batch: parsed.data.batch, codes } };
  });
}

export async function revokeCodesAction(batch: string): Promise<ActionResult> {
  return asAdmin(async (admin) => {
    const name = typeof batch === "string" ? batch.slice(0, 40) : "";
    if (!name) return { ok: false, error: "Lot introuvable." };
    const count = await revokeUnusedCodes(name);
    await audit(admin.id, "codes.revoked", { batch: name, count });
    refresh();
    return { ok: true, message: `${count} code${count > 1 ? "s" : ""} révoqué${count > 1 ? "s" : ""}.` };
  });
}

// ─── Reviews ───────────────────────────────────────────────────────────

export async function deleteReviewAction(input: { id: string; reason: string }): Promise<ActionResult> {
  return asAdmin(async (admin) => {
    const parsed = deleteReviewSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
    const done = await softDeleteReview(parsed.data.id, admin.id, parsed.data.reason || null);
    if (!done) return { ok: false, error: "Cet avis a déjà été supprimé." };
    await audit(admin.id, "review.deleted", { id: parsed.data.id, reason: parsed.data.reason || null });
    refresh();
    return { ok: true, message: "Avis supprimé. Il disparaît du site en quelques secondes." };
  });
}

export async function restoreReviewAction(id: string): Promise<ActionResult> {
  return asAdmin(async (admin) => {
    if (!uuidSchema.safeParse(id).success) return { ok: false, error: "Avis introuvable." };
    const done = await restoreReview(id);
    if (!done) return { ok: false, error: "Cet avis est déjà publié." };
    await audit(admin.id, "review.restored", { id });
    refresh();
    return { ok: true, message: "Avis rétabli." };
  });
}
