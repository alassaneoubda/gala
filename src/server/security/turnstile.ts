import "server-only";
import { isProduction, turnstileConfig } from "@/server/env";

type SiteverifyResponse = { success: boolean; "error-codes"?: string[] };

/**
 * Server-side Cloudflare Turnstile check. The widget alone proves nothing:
 * only this call against siteverify does.
 */
export async function verifyTurnstile(token: string | null | undefined, ip: string): Promise<boolean> {
  const { secretKey } = turnstileConfig();
  if (!secretKey) {
    if (isProduction) throw new Error("TURNSTILE_SECRET_KEY manquant en production");
    return true;
  }
  if (!token || token.length > 2048) return false;

  const body = new URLSearchParams({ secret: secretKey, response: token });
  if (ip !== "unknown") body.set("remoteip", ip);

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as SiteverifyResponse;
    return data.success === true;
  } catch {
    return false;
  }
}
