import { createHmac, timingSafeEqual } from "node:crypto";

// GET /api/webhooks/whatsapp — a Meta chama isso uma vez ao configurar o
// webhook, mandando um token que precisa bater com o que está salvo.
export function verifyWebhookChallenge(params: {
  mode: string | null;
  token: string | null;
  challenge: string | null;
  expectedVerifyToken: string;
}): string | null {
  const { mode, token, challenge, expectedVerifyToken } = params;
  if (mode !== "subscribe") return null;
  if (!token || !challenge) return null;
  if (token !== expectedVerifyToken) return null;
  return challenge;
}

// POST /api/webhooks/whatsapp — a Meta assina o corpo com HMAC-SHA256 usando
// o App Secret. Sem validar isso, qualquer um poderia forjar mensagens.
export function verifyWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string | null;
  appSecret: string;
}): boolean {
  const { rawBody, signatureHeader, appSecret } = params;
  if (!signatureHeader?.startsWith("sha256=")) return false;

  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");
  const received = signatureHeader.slice("sha256=".length);

  const expectedBuf = Buffer.from(expected, "hex");
  const receivedBuf = Buffer.from(received, "hex");
  if (expectedBuf.length !== receivedBuf.length) return false;

  return timingSafeEqual(expectedBuf, receivedBuf);
}
