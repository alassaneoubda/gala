import { after } from "next/server";
import { siteUrl, whatsappConfig } from "@/server/env";
import { safeEqual } from "@/server/security/crypto";
import { rateLimit } from "@/server/security/rate-limit";
import { confirmFromWhatsapp, phoneHash, webhookReply } from "@/server/services/votes";
import { extractTextMessages, markAsRead, sendTextReply, verifyWebhookSignature } from "@/server/whatsapp/cloud-api";

/** Meta calls this once when the webhook URL is saved in the app dashboard. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const { verifyToken } = whatsappConfig();
  const token = params.get("hub.verify_token") ?? "";
  if (params.get("hub.mode") === "subscribe" && verifyToken && safeEqual(token, verifyToken)) {
    return new Response(params.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get("x-hub-signature-256"))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }

  const replies: { to: string; body: string; messageId: string }[] = [];
  for (const message of extractTextMessages(payload)) {
    // A phone flooding the number is ignored quietly; it cannot vote twice anyway.
    const limited = await rateLimit(`wa:${phoneHash(message.from)}`, 12, 10 * 60);
    if (!limited.ok) continue;

    // If the database is down this throws, Meta gets a 500 and retries later: idempotency handles replays.
    const outcome = await confirmFromWhatsapp(message.from, message.text, message.messageId);
    const body = webhookReply(outcome, siteUrl());
    if (body) replies.push({ to: message.from, body, messageId: message.messageId });
  }

  // The vote is already committed; replies are sent after acknowledging Meta.
  after(async () => {
    for (const r of replies) {
      await markAsRead(r.messageId);
      await sendTextReply(r.to, r.body, r.messageId);
    }
  });

  return new Response("OK", { status: 200 });
}
