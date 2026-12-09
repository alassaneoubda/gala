import "server-only";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variable d'environnement manquante : ${name} (voir .env.example)`);
  return value;
}

function optional(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

/** Secret used for HMAC of phone numbers, codes, IPs and author tokens. Never sent to the client. */
export function appSecret(): string {
  const secret = required("APP_SECRET");
  if (secret.length < 32) throw new Error("APP_SECRET doit contenir au moins 32 caractères");
  return secret;
}

export const isProduction = process.env.NODE_ENV === "production";

export function turnstileConfig() {
  return {
    siteKey: optional("NEXT_PUBLIC_TURNSTILE_SITE_KEY"),
    secretKey: optional("TURNSTILE_SECRET_KEY"),
  };
}

export function whatsappConfig() {
  return {
    accessToken: optional("WHATSAPP_ACCESS_TOKEN"),
    phoneNumberId: optional("WHATSAPP_PHONE_NUMBER_ID"),
    appSecret: optional("WHATSAPP_APP_SECRET"),
    verifyToken: optional("WHATSAPP_VERIFY_TOKEN"),
    graphVersion: optional("WHATSAPP_GRAPH_VERSION") ?? "v23.0",
  };
}

/** Booleans only, safe to show in the admin: which integrations are wired up. */
export function integrationStatus() {
  const wa = whatsappConfig();
  const ts = turnstileConfig();
  return {
    whatsappApi: Boolean(wa.accessToken && wa.phoneNumberId && wa.appSecret && wa.verifyToken),
    turnstile: Boolean(ts.siteKey && ts.secretKey),
  };
}

export function adminBootstrap() {
  return {
    username: optional("ADMIN_USERNAME") ?? "admin",
    password: optional("ADMIN_INITIAL_PASSWORD"),
  };
}

/** Public base URL, used in WhatsApp replies. Falls back to Vercel's production URL. */
export function siteUrl(): string {
  const explicit = optional("SITE_URL");
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = optional("VERCEL_PROJECT_PRODUCTION_URL");
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}

/** Initial value only: once saved from the admin, the database value wins. */
export function defaultWhatsappChannelUrl(): string {
  return optional("WHATSAPP_CHANNEL_URL") ?? "";
}
