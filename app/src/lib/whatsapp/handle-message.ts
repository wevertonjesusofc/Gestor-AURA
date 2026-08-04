import type { Company } from "@/generated/prisma/client";
import { describeParsedCommand, WRITE_INTENTS } from "@/lib/aura-nlu";
import { executeCommand } from "@/lib/aura-command-executor";
import { computeActions, applyPreferences } from "@/lib/aura-actions";
import { db } from "@/lib/db";
import { detectWhatsAppIntent } from "./intent";
import { buildWeeklyReport, buildDailySummary } from "./report";
import {
  formatWeeklyReport,
  formatDailySummary,
  formatFinancialDetail,
  formatCommercialDetail,
  formatProjectDetail,
  formatPendingActionsList,
  buildConfirmationPrompt,
  UNKNOWN_COMMAND_REPLY,
} from "./response";
import {
  getActiveConversation,
  parseContext,
  saveConversationContext,
  clearConversationContext,
} from "./conversation";

async function fetchActionsSnapshot(companyId: string, now: Date) {
  const [financeEntries, projects, leads, clients, agendaEvents, documents, preferences] =
    await Promise.all([
      db.financeEntry.findMany({ where: { companyId } }),
      db.project.findMany({
        where: { companyId },
        select: { id: true, title: true, status: true, value: true, endDate: true, team: true },
      }),
      db.lead.findMany({
        where: { companyId },
        select: { id: true, name: true, stage: true, createdAt: true },
      }),
      db.client.findMany({ where: { companyId }, select: { id: true, name: true, status: true } }),
      db.agendaEvent.findMany({ where: { companyId }, select: { id: true, title: true, date: true } }),
      db.document.findMany({ where: { companyId }, select: { id: true, title: true, status: true } }),
      db.auraActionPreference.findMany({ where: { companyId } }),
    ]);

  const { urgente, atencao } = computeActions({
    now,
    financeEntries,
    projects,
    leads,
    clients,
    agendaEvents,
    documents,
  });
  return {
    urgente: applyPreferences(urgente, preferences, now),
    atencao: applyPreferences(atencao, preferences, now),
  };
}

// Orquestra: intent → dados reais → resposta. Nunca grava nada sem
// confirmação prévia (WRITE_INTENTS passa pelo prompt "1/2/3" antes de
// chamar executeCommand). O único motor financeiro usado aqui é o mesmo do
// chat e do Comando Rápido — lib/aura-command-executor.ts.
export async function handleIncomingText(
  company: Company,
  phoneNumber: string,
  rawText: string
): Promise<string> {
  const trimmed = rawText.trim();
  const now = new Date();

  const conversation = await getActiveConversation(company.id, phoneNumber);
  const context = conversation ? parseContext(conversation.context) : {};

  if (context.pendingCommand) {
    if (/^(1|confirmar|sim)$/i.test(trimmed)) {
      const result = await executeCommand(company.id, context.pendingCommand);
      await clearConversationContext(company.id, phoneNumber);
      return `✅ ${result.reply}`;
    }
    if (/^(3|cancelar|n[aã]o)$/i.test(trimmed)) {
      await clearConversationContext(company.id, phoneNumber);
      return "Ok, cancelado. Nada foi registrado.";
    }
    if (/^(2|editar)$/i.test(trimmed)) {
      await clearConversationContext(company.id, phoneNumber);
      return "Beleza, manda de novo como deveria ficar.";
    }
    // qualquer outra coisa: trata como mensagem nova, sem forçar resposta 1/2/3
  }

  if (context.lastReportKind === "weekly") {
    const lower = trimmed.toLowerCase();
    if (/financeiro/.test(lower)) {
      const data = await buildWeeklyReport(company.id, now);
      return formatFinancialDetail(data);
    }
    if (/comercial/.test(lower)) {
      const data = await buildWeeklyReport(company.id, now);
      return formatCommercialDetail(data);
    }
    if (/projeto/.test(lower)) {
      const data = await buildWeeklyReport(company.id, now);
      return formatProjectDetail(data);
    }
    if (/pend[eê]ncia/.test(lower)) {
      const { urgente, atencao } = await fetchActionsSnapshot(company.id, now);
      return formatPendingActionsList(urgente, atencao);
    }
  }

  const intent = detectWhatsAppIntent(trimmed);

  switch (intent.kind) {
    case "weekly_report": {
      const data = await buildWeeklyReport(company.id, now);
      await saveConversationContext(company.id, phoneNumber, { lastReportKind: "weekly" }, "weekly_report");
      return formatWeeklyReport(data);
    }
    case "daily_summary": {
      const data = await buildDailySummary(company.id, now);
      return formatDailySummary(data, now);
    }
    case "financial_summary": {
      const data = await buildWeeklyReport(company.id, now);
      return formatFinancialDetail(data);
    }
    case "commercial_summary": {
      const data = await buildWeeklyReport(company.id, now);
      return formatCommercialDetail(data);
    }
    case "project_summary": {
      const data = await buildWeeklyReport(company.id, now);
      return formatProjectDetail(data);
    }
    case "pending_actions": {
      const { urgente, atencao } = await fetchActionsSnapshot(company.id, now);
      return formatPendingActionsList(urgente, atencao);
    }
    case "command": {
      const command = intent.command;
      if (command.intent === "desconhecido") {
        return UNKNOWN_COMMAND_REPLY;
      }
      if (WRITE_INTENTS.has(command.intent)) {
        const description = describeParsedCommand(command) ?? "essa ação";
        await saveConversationContext(company.id, phoneNumber, { pendingCommand: command }, command.intent);
        return buildConfirmationPrompt(description);
      }
      const result = await executeCommand(company.id, command);
      return result.reply;
    }
  }
}
