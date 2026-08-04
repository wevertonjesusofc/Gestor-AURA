// Formato real do payload de webhook da Cloud API da Meta.
// https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks/payload-examples
export type WhatsAppWebhookPayload = {
  object?: string;
  entry?: Array<{
    id?: string;
    changes?: Array<{
      field?: string;
      value?: {
        metadata?: { phone_number_id?: string; display_phone_number?: string };
        contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
        messages?: Array<{
          from?: string;
          id?: string;
          timestamp?: string;
          type?: string;
          text?: { body?: string };
          audio?: { id?: string; mime_type?: string };
        }>;
      };
    }>;
  }>;
};

export type ParsedIncomingMessage = {
  phoneNumberId: string;
  from: string;
  externalMessageId: string;
  contactName: string | null;
  type: "text" | "audio" | "unsupported";
  text: string | null;
  mediaId: string | null;
};

// Uma mesma requisição pode trazer mais de uma mensagem (raro, mas o formato
// permite). Devolvemos todas já normalizadas; mensagens sem `messages` (ex:
// eventos de status "delivered"/"read") são ignoradas — não é conteúdo pra
// processar.
export function parseIncomingMessages(payload: WhatsAppWebhookPayload): ParsedIncomingMessage[] {
  const result: ParsedIncomingMessage[] = [];

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      if (!value?.messages?.length) continue;

      const phoneNumberId = value.metadata?.phone_number_id;
      if (!phoneNumberId) continue;

      const contactName = value.contacts?.[0]?.profile?.name ?? null;

      for (const msg of value.messages) {
        if (!msg.from || !msg.id) continue;

        if (msg.type === "text" && msg.text?.body) {
          result.push({
            phoneNumberId,
            from: msg.from,
            externalMessageId: msg.id,
            contactName,
            type: "text",
            text: msg.text.body,
            mediaId: null,
          });
        } else if (msg.type === "audio" && msg.audio?.id) {
          result.push({
            phoneNumberId,
            from: msg.from,
            externalMessageId: msg.id,
            contactName,
            type: "audio",
            text: null,
            mediaId: msg.audio.id,
          });
        } else {
          result.push({
            phoneNumberId,
            from: msg.from,
            externalMessageId: msg.id,
            contactName,
            type: "unsupported",
            text: null,
            mediaId: null,
          });
        }
      }
    }
  }

  return result;
}
