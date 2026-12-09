import "server-only";
import { createHmac } from "node:crypto";
import { whatsappConfig } from "@/server/env";
import { safeEqual } from "@/server/security/crypto";

/** Meta signs every webhook body with the app secret (X-Hub-Signature-256: sha256=<hex>). */
export function verifyWebhookSignature(rawBody: string, header: string | null): boolean {
  const { appSecret } = whatsappConfig();
  if (!appSecret || !header?.startsWith("sha256=")) return false;
  const expected = "sha256=" + createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");
  return safeEqual(expected, header);
}

export type IncomingText = { messageId: string; from: string; text: string };

type WebhookPayload = {
  object?: string;
  entry?: {
    changes?: {
      field?: string;
      value?: {
        metadata?: { phone_number_id?: string };
        messages?: { id?: string; from?: string; type?: string; text?: { body?: string } }[];
      };
    }[];
  }[];
};

/** Extracts text messages addressed to our number; status updates and media are ignored. */
export function extractTextMessages(payload: unknown): IncomingText[] {
  const { phoneNumberId } = whatsappConfig();
  const out: IncomingText[] = [];
  const data = payload as WebhookPayload;
  if (data?.object !== "whatsapp_business_account") return out;

  for (const entry of data.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field !== "messages") continue;
      const value = change.value;
      if (phoneNumberId && value?.metadata?.phone_number_id !== phoneNumberId) continue;
      for (const m of value?.messages ?? []) {
        if (m.type !== "text" || !m.id || !m.from || typeof m.text?.body !== "string") continue;
        out.push({ messageId: m.id, from: m.from, text: m.text.body.slice(0, 500) });
      }
    }
  }
  return out;
}

/**
 * Free-form reply. It is free because the voter wrote first: Meta does not bill
 * service replies sent inside the 24 h customer-service window.
 */
export async function sendTextReply(to: string, body: string, replyToMessageId?: string): Promise<boolean> {
  const { accessToken, phoneNumberId, graphVersion } = whatsappConfig();
  if (!accessToken || !phoneNumberId) return false;
  try {
    const res = await fetch(`https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "text",
        text: { preview_url: false, body },
        ...(replyToMessageId ? { context: { message_id: replyToMessageId } } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("WhatsApp reply failed", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (error) {
    console.error("WhatsApp reply failed", error);
    return false;
  }
}

/** Mark as read so the voter sees blue ticks while the confirmation is on its way. */
export async function markAsRead(messageId: string): Promise<void> {
  const { accessToken, phoneNumberId, graphVersion } = whatsappConfig();
  if (!accessToken || !phoneNumberId) return;
  await fetch(`https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", status: "read", message_id: messageId }),
    signal: AbortSignal.timeout(5000),
  }).catch(() => undefined);
}
