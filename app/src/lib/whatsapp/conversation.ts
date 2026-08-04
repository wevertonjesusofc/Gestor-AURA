import { db } from "@/lib/db";
import type { ParsedCommand } from "@/lib/aura-nlu";

const CONTEXT_TTL_MS = 30 * 60 * 1000;

export type ConversationContext = {
  pendingCommand?: ParsedCommand;
  lastReportKind?: "weekly";
};

// Devolve a conversa só se ainda estiver dentro da janela de 30 minutos —
// depois disso é tratada como uma conversa nova (spec Fase 10 §17).
export async function getActiveConversation(companyId: string, phoneNumber: string) {
  const convo = await db.whatsAppConversation.findUnique({
    where: { companyId_phoneNumber: { companyId, phoneNumber } },
  });
  if (!convo) return null;
  if (Date.now() - convo.lastMessageAt.getTime() > CONTEXT_TTL_MS) return null;
  return convo;
}

export function parseContext(raw: string | null): ConversationContext {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as ConversationContext;
    const command = parsed.pendingCommand as unknown as Record<string, unknown> | undefined;
    if (command && typeof command.date === "string") {
      command.date = new Date(command.date);
    }
    return parsed;
  } catch {
    return {};
  }
}

export async function saveConversationContext(
  companyId: string,
  phoneNumber: string,
  context: ConversationContext,
  lastIntent: string
) {
  await db.whatsAppConversation.upsert({
    where: { companyId_phoneNumber: { companyId, phoneNumber } },
    update: { context: JSON.stringify(context), lastIntent, lastMessageAt: new Date() },
    create: {
      companyId,
      phoneNumber,
      context: JSON.stringify(context),
      lastIntent,
      lastMessageAt: new Date(),
    },
  });
}

export async function clearConversationContext(companyId: string, phoneNumber: string) {
  await db.whatsAppConversation.updateMany({
    where: { companyId, phoneNumber },
    data: { context: null },
  });
}
