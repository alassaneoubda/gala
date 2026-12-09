"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import {
  checkAdminPassword,
  endAdminSession,
  isAdmin,
  startAdminSession,
} from "@/lib/session";

export type LoginState = { error: string | null };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!process.env.ADMIN_PASSWORD) {
    return { error: "ADMIN_PASSWORD n'est pas configuré sur le serveur." };
  }
  const password = String(formData.get("password") ?? "");
  if (!checkAdminPassword(password)) {
    return { error: "Mot de passe incorrect." };
  }
  await startAdminSession();
  refresh();
  return { error: null };
}

export async function logout() {
  await endAdminSession();
  refresh();
}

async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Non autorisé");
}

export async function resetVotes() {
  await requireAdmin();
  await db()`TRUNCATE votes`;
}

export async function deleteReview(id: number) {
  await requireAdmin();
  if (!Number.isSafeInteger(id)) return;
  await db()`DELETE FROM reviews WHERE id = ${id}`;
}
