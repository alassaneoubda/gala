import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { EventSettings } from "@/generated/prisma/client";
import { prisma } from "@/server/db/prisma";
import { defaultWhatsappChannelUrl } from "@/server/env";

export const SETTINGS_TAG = "settings";

/** Always fresh: use it for every decision that matters (vote open, mode, participant range). */
export async function getSettings(): Promise<EventSettings> {
  const existing = await prisma.eventSettings.findUnique({ where: { id: 1 } });
  if (existing) return existing;
  return prisma.eventSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, whatsappChannelUrl: defaultWhatsappChannelUrl() },
  });
}

export type PublicSettings = Pick<
  EventSettings,
  | "eventTitle"
  | "theme"
  | "dates"
  | "hours"
  | "venue"
  | "whatsappChannelUrl"
  | "maxParticipants"
  | "voteOpen"
  | "voteMode"
  | "reviewsOpen"
>;

/**
 * Cached for display only: admin saves expire it at once (updateTag), otherwise it refreshes
 * every minute. Every write path re-checks with getSettings(), so a stale display never lets
 * a vote through. `stale` must stay ≥ 5 min or the data drops out of the App Shell.
 */
export async function getPublicSettings(): Promise<PublicSettings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("minutes");
  const s = await getSettings();
  return {
    eventTitle: s.eventTitle,
    theme: s.theme,
    dates: s.dates,
    hours: s.hours,
    venue: s.venue,
    whatsappChannelUrl: s.whatsappChannelUrl,
    maxParticipants: s.maxParticipants,
    voteOpen: s.voteOpen,
    voteMode: s.voteMode,
    reviewsOpen: s.reviewsOpen,
  };
}

export type SettingsUpdate = Partial<Omit<EventSettings, "id" | "updatedAt">>;

export async function saveSettings(data: SettingsUpdate): Promise<{ before: EventSettings; after: EventSettings }> {
  const before = await getSettings();
  const after = await prisma.eventSettings.update({ where: { id: 1 }, data });
  return { before, after };
}

/** Field-level diff for the audit log. */
export function diffSettings(before: EventSettings, after: EventSettings): Record<string, { from: unknown; to: unknown }> {
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  for (const key of Object.keys(after) as (keyof EventSettings)[]) {
    if (key === "updatedAt" || key === "id") continue;
    if (before[key] !== after[key]) changes[key] = { from: before[key], to: after[key] };
  }
  return changes;
}
