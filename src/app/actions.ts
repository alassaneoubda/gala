"use server";

import { refresh } from "next/cache";
import { MAX_PARTICIPANTS, REVIEW_MAX_LENGTH } from "@/lib/config";
import { db } from "@/lib/db";
import { ensureVisitorId } from "@/lib/session";

export type VoteState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "already" }
  | { status: "error"; message: string };

export async function castVote(_prev: VoteState, formData: FormData): Promise<VoteState> {
  const raw = String(formData.get("participant") ?? "").trim();
  const participant = Number(raw);

  if (!/^\d{1,3}$/.test(raw) || participant < 1 || participant > MAX_PARTICIPANTS) {
    return {
      status: "error",
      message: `Entre un numéro entre 1 et ${MAX_PARTICIPANTS}.`,
    };
  }

  try {
    const voterId = await ensureVisitorId();
    const rows = await db()`
      INSERT INTO votes (voter_id, participant)
      VALUES (${voterId}, ${participant})
      ON CONFLICT (voter_id) DO NOTHING
      RETURNING participant
    `;
    return rows.length > 0 ? { status: "success" } : { status: "already" };
  } catch (error) {
    console.error("castVote", error);
    return {
      status: "error",
      message: "Le vote n'est pas passé. Vérifie ta connexion et réessaie.",
    };
  }
}

export type ReviewState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; message: string };

export async function postReview(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const content = String(formData.get("content") ?? "").trim();

  if (content.length === 0) {
    return { status: "error", message: "Écris ton avis avant d'envoyer." };
  }
  if (content.length > REVIEW_MAX_LENGTH) {
    return {
      status: "error",
      message: `Ton avis dépasse ${REVIEW_MAX_LENGTH} caractères. Raccourcis-le un peu.`,
    };
  }

  try {
    const authorId = await ensureVisitorId();
    const rows = await db()`
      INSERT INTO reviews (content, author_id)
      SELECT ${content}, ${authorId}
      WHERE NOT EXISTS (
        SELECT 1 FROM reviews
        WHERE author_id = ${authorId} AND created_at > now() - interval '30 seconds'
      )
      RETURNING id
    `;
    if (rows.length === 0) {
      return {
        status: "error",
        message: "Tu viens déjà d'envoyer un avis. Attends 30 secondes avant le suivant.",
      };
    }
    refresh();
    return { status: "success" };
  } catch (error) {
    console.error("postReview", error);
    return {
      status: "error",
      message: "Ton avis n'est pas parti. Vérifie ta connexion et réessaie.",
    };
  }
}
