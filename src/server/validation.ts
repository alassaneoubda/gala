import "server-only";
import { z } from "zod";

export const participantSchema = z.coerce
  .number({ error: "Indique un numéro de participant." })
  .int("Le numéro doit être un nombre entier.")
  .min(1, "Le numéro doit être au moins 1.")
  .max(999, "Ce numéro de participant n'existe pas.");

export const turnstileField = z.string().max(2048).optional().default("");

export const whatsappVoteSchema = z.object({
  participant: participantSchema,
  turnstile: turnstileField,
});

export const codeVoteSchema = z.object({
  participant: participantSchema,
  code: z.string().trim().min(1, "Saisis ton code de vote.").max(20, "Ce code n'est pas valide."),
  turnstile: turnstileField,
});

export const reviewSchema = z.object({
  content: z.string().max(2000, "Ton avis est trop long."),
  // Honeypot: hidden from humans, bots tend to fill every field.
  website: z.string().max(200).optional().default(""),
  turnstile: turnstileField,
});

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Saisis ton identifiant.").max(40),
  password: z.string().min(1, "Saisis ton mot de passe.").max(200),
});

export const passwordChangeSchema = z
  .object({
    current: z.string().min(1, "Saisis ton mot de passe actuel.").max(200),
    next: z.string().min(10, "Au moins 10 caractères.").max(200),
    confirm: z.string().max(200),
  })
  .refine((d) => d.next === d.confirm, { path: ["confirm"], message: "Les deux mots de passe ne correspondent pas." });

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https:\/\/(www\.)?(whatsapp\.com|chat\.whatsapp\.com|wa\.me)\//i.test(v), {
    message: "Le lien doit être un lien WhatsApp en https (whatsapp.com/channel/…, chat.whatsapp.com/… ou wa.me/…).",
  });

export const settingsSchema = z.object({
  eventTitle: z.string().trim().min(2).max(80),
  theme: z.string().trim().min(2).max(120),
  dates: z.string().trim().min(2).max(80),
  hours: z.string().trim().min(2).max(80),
  venue: z.string().trim().min(2).max(120),
  whatsappChannelUrl: optionalUrl,
  galaWhatsappNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s.+()-]/g, ""))
    .refine((v) => v === "" || /^\d{8,15}$/.test(v), {
      message: "Numéro au format international sans +, par exemple 2250700000000.",
    }),
  maxParticipants: z.coerce.number().int().min(1, "Au moins 1 participant.").max(999, "999 participants maximum."),
  voteOpen: z.boolean(),
  voteMode: z.enum(["WHATSAPP", "CODE", "BOTH"]),
  reviewsOpen: z.boolean(),
});

export const generateCodesSchema = z.object({
  count: z.coerce.number().int().min(1, "Au moins 1 code.").max(2000, "2 000 codes maximum par lot."),
  batch: z
    .string()
    .trim()
    .min(1, "Donne un nom au lot.")
    .max(40)
    .regex(/^[\p{L}\p{N} _-]+$/u, "Lettres, chiffres, espaces, tirets uniquement."),
});

export const RESET_CONFIRMATION = "RÉINITIALISER";

export const resetVotesSchema = z.object({
  confirmation: z
    .string()
    .trim()
    // Accents are optional: not every keyboard types É easily.
    .refine((v) => v.normalize("NFD").replace(/\p{Diacritic}/gu, "").toUpperCase() === "REINITIALISER", { message: `Tape exactement ${RESET_CONFIRMATION} pour confirmer.` }),
  password: z.string().min(1, "Saisis ton mot de passe.").max(200),
});

export const deleteReviewSchema = z.object({
  id: z.uuid(),
  reason: z.string().trim().max(200, "200 caractères maximum.").optional().default(""),
});

export const uuidSchema = z.uuid();

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Données invalides.";
}
