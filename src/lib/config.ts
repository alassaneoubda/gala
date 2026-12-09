export const MAX_PARTICIPANTS = Number(process.env.MAX_PARTICIPANTS ?? 99);

export const WHATSAPP_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL ?? "";

export const REVIEW_MAX_LENGTH = 500;

export function formatParticipant(n: number) {
  return `N°${String(n).padStart(2, "0")}`;
}
