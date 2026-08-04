const GRAPH_API_VERSION = process.env.WHATSAPP_API_VERSION || "v21.0";

// Envia uma mensagem de texto pela Cloud API. `phoneNumberId` é o ID do
// número da empresa (não o número do destinatário), `to` é o número do
// destinatário no formato só-dígitos.
export async function sendWhatsAppText({
  phoneNumberId,
  accessToken,
  to,
  text,
}: {
  phoneNumberId: string;
  accessToken: string;
  to: string;
  text: string;
}): Promise<void> {
  const res = await fetch(
    `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: text },
      }),
    }
  );

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Envio ao WhatsApp falhou (${res.status}): ${body.slice(0, 200)}`);
  }
}
