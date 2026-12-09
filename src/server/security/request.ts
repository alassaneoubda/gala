import "server-only";
import { headers } from "next/headers";
import { hmac } from "@/server/security/crypto";

/** On Vercel the platform overwrites x-forwarded-for / x-real-ip, so the first value is trustworthy. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/** IPs are personal data: only a keyed hash is stored or used as a rate-limit key. */
export async function clientIpHash(): Promise<string> {
  return hmac("ip", await clientIp());
}

export async function userAgent(): Promise<string | null> {
  return (await headers()).get("user-agent")?.slice(0, 200) ?? null;
}

/**
 * CSRF guard for Route Handlers (Server Actions already compare Origin and Host).
 * Browsers always send Origin on cross-site POSTs, so a missing or foreign Origin is rejected.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
