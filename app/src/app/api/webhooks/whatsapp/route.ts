import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { verifyWebhookChallenge, verifyWebhookSignature } from "@/lib/whatsapp/security";
import { parseIncomingMessages, type ParsedIncomingMessage } from "@/lib/whatsapp/message-parser";
import { getCompanyByPhoneNumberId } from "@/lib/whatsapp/company-lookup";
import { normalizePhoneNumber } from "@/lib/whatsapp/phone";
import { downloadWhatsAppMedia } from "@/lib/whatsapp/media";
import { getConfiguredTranscriptionProvider } from "@/lib/whatsapp/transcription";
import { sendWhatsAppText } from "@/lib/whatsapp/client";
import { handleIncomingText } from "@/lib/whatsapp/handle-message";
import {
  UNSUPPORTED_MESSAGE_REPLY,
  TRANSCRIPTION_NOT_CONFIGURED_REPLY,
} from "@/lib/whatsapp/response";

// GET — validação do webhook (a Meta chama isso uma vez ao salvar a
// configuração no App Dashboard).
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;

  if (!expected) {
    return NextResponse.json({ error: "WHATSAPP_VERIFY_TOKEN não configurado" }, { status: 500 });
  }

  const challenge = verifyWebhookChallenge({
    mode: searchParams.get("hub.mode"),
    token: searchParams.get("hub.verify_token"),
    challenge: searchParams.get("hub.challenge"),
    expectedVerifyToken: expected,
  });

  if (!challenge) {
    return NextResponse.json({ error: "Falha na verificação" }, { status: 403 });
  }

  return new NextResponse(challenge, { status: 200 });
}

// POST — recebimento de eventos. Fica fino de propósito: valida, confere
// duplicidade e delega pro handler central (lib/whatsapp/handle-message.ts).
export async function POST(request: NextRequest) {
  const rawBody = await request.text();

  const appSecret = process.env.WHATSAPP_APP_SECRET;
  if (appSecret) {
    const valid = verifyWebhookSignature({
      rawBody,
      signatureHeader: request.headers.get("x-hub-signature-256"),
      appSecret,
    });
    if (!valid) {
      return NextResponse.json({ error: "assinatura inválida" }, { status: 401 });
    }
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const messages = parseIncomingMessages(payload as Parameters<typeof parseIncomingMessages>[0]);

  for (const message of messages) {
    try {
      await processMessage(message);
    } catch (err) {
      console.error("[whatsapp webhook] erro processando mensagem:", err);
    }
  }

  // A Meta ignora o corpo da resposta — só o status 200 importa, e precisa
  // ser rápido pra não estourar o timeout do webhook.
  return NextResponse.json({ success: true });
}

async function processMessage(message: ParsedIncomingMessage) {
  const company = await getCompanyByPhoneNumberId(message.phoneNumberId);
  if (!company || !company.whatsappAccessToken) {
    // Número não vinculado a nenhuma empresa — ignora silenciosamente, sem
    // revelar nada (spec Fase 10 §5).
    return;
  }

  const existing = await db.whatsAppMessageLog.findUnique({
    where: { externalMessageId: message.externalMessageId },
  });
  if (existing) {
    // Idempotência — a Meta pode reenviar o mesmo evento.
    return;
  }

  await db.whatsAppMessageLog.create({
    data: {
      companyId: company.id,
      direction: "inbound",
      messageType: message.type,
      externalMessageId: message.externalMessageId,
      status: "received",
    },
  });

  await db.company.update({
    where: { id: company.id },
    data: { whatsappLastMessageAt: new Date() },
  });

  const phoneNumber = normalizePhoneNumber(message.from);
  let intent: string | null = null;

  try {
    let replyText: string;

    if (message.type === "unsupported") {
      replyText = UNSUPPORTED_MESSAGE_REPLY;
    } else if (message.type === "audio" && message.mediaId) {
      const provider = getConfiguredTranscriptionProvider();
      if (!provider) {
        replyText = TRANSCRIPTION_NOT_CONFIGURED_REPLY;
      } else {
        const media = await downloadWhatsAppMedia(message.mediaId, company.whatsappAccessToken);
        const transcribed = await provider.transcribe(media);

        await sendWhatsAppText({
          phoneNumberId: company.whatsappPhoneId!,
          accessToken: company.whatsappAccessToken,
          to: phoneNumber,
          text: `🎙️ Entendi: "${transcribed}"\n\nConsultando os dados da sua empresa...`,
        });

        replyText = await handleIncomingText(company, phoneNumber, transcribed);
        intent = "audio_command";
      }
    } else {
      replyText = await handleIncomingText(company, phoneNumber, message.text ?? "");
    }

    await sendWhatsAppText({
      phoneNumberId: company.whatsappPhoneId!,
      accessToken: company.whatsappAccessToken,
      to: phoneNumber,
      text: replyText,
    });

    await db.whatsAppMessageLog.updateMany({
      where: { externalMessageId: message.externalMessageId },
      data: { status: "processed", intent },
    });
  } catch (err) {
    console.error("[whatsapp webhook] erro no processamento:", err);
    await db.whatsAppMessageLog.updateMany({
      where: { externalMessageId: message.externalMessageId },
      data: { status: "error" },
    });
  }
}
