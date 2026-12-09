import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const VISITOR_COOKIE = "gala_visitor";
const ADMIN_COOKIE = "gala_admin";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const baseCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function readVisitorId() {
  const value = (await cookies()).get(VISITOR_COOKIE)?.value;
  return value && UUID_RE.test(value) ? value : null;
}

/** Only callable from a Server Action or Route Handler (sets a cookie). */
export async function ensureVisitorId() {
  const existing = await readVisitorId();
  if (existing) return existing;
  const id = randomUUID();
  (await cookies()).set(VISITOR_COOKIE, id, {
    ...baseCookie,
    maxAge: 60 * 60 * 24 * 60,
  });
  return id;
}

function adminToken() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  return createHmac("sha256", password).update("gala-admin-session").digest("hex");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function checkAdminPassword(input: string) {
  const password = process.env.ADMIN_PASSWORD;
  return Boolean(password) && safeEqual(input, password!);
}

export async function isAdmin() {
  const expected = adminToken();
  const value = (await cookies()).get(ADMIN_COOKIE)?.value;
  return Boolean(expected && value && safeEqual(value, expected));
}

export async function startAdminSession() {
  const token = adminToken();
  if (!token) return;
  (await cookies()).set(ADMIN_COOKIE, token, {
    ...baseCookie,
    sameSite: "strict",
    maxAge: 60 * 60 * 24 * 3,
  });
}

export async function endAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}
