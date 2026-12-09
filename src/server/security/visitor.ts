import "server-only";
import { cookies } from "next/headers";
import { isProduction } from "@/server/env";
import { randomToken } from "@/server/security/crypto";

const COOKIE = isProduction ? "__Host-gala_visitor" : "gala_visitor";

/**
 * Anonymous browser token. It is NOT what makes a vote unique (the phone number or the code is);
 * it only ties a pending WhatsApp intent to the browser that created it and throttles reviews.
 */
export async function readVisitorToken(): Promise<string | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
}

/** Server Actions and Route Handlers only (it may set a cookie). */
export async function ensureVisitorToken(): Promise<string> {
  const existing = await readVisitorToken();
  if (existing) return existing;
  const token = randomToken();
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return token;
}
