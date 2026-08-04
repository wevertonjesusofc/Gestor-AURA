import { formatBRL } from "@/components/StatCard";
import type { AuraAction } from "@/lib/aura-actions";
import type { WeeklyReportData, DailySummaryData } from "./report";

function formatPeriod(start: Date, end: Date) {
  const fmt = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" });
  return `${fmt(start)} a ${fmt(end)}`;
}

export function formatWeeklyReport(data: WeeklyReportData): string {
  const semMovimentacao =
    data.financeiro.recebido === 0 &&
    data.financeiro.despesasPagas === 0 &&
    data.comercial.novosLeads === 0 &&
    data.comercial.vendasFechadas === 0;

  if (semMovimentacao) {
    return [
      "🤖 Resumo semanal da Aura",
      "",
      "Não encontramos movimentações registradas nesta semana.",
      "",
      "Para gerar análises mais completas, registre projetos, vendas, recebimentos, despesas e compromissos na Aura.",
    ].join("\n");
  }

  const lines = [
    "🤖 Resumo semanal da Aura",
    `📅 Período: ${formatPeriod(data.periodStart, data.periodEnd)}`,
    "",
    "💰 Financeiro",
    `• Recebido: ${formatBRL(data.financeiro.recebido)}`,
    `• A receber: ${formatBRL(data.financeiro.aReceber)}`,
    `• Despesas pagas: ${formatBRL(data.financeiro.despesasPagas)}`,
    `• Contas pendentes: ${formatBRL(data.financeiro.contasPendentes)}`,
    `• Lucro realizado: ${formatBRL(data.financeiro.lucroRealizado)}`,
    "",
    "🎥 Projetos",
    `• ${data.projetos.concluidos} concluído${data.projetos.concluidos === 1 ? "" : "s"}`,
    `• ${data.projetos.ativos} em andamento`,
    `• ${data.projetos.proximoDoPrazo} próximo${data.projetos.proximoDoPrazo === 1 ? "" : "s"} do prazo`,
    "",
    "🤝 Comercial",
    `• ${data.comercial.novosLeads} novo${data.comercial.novosLeads === 1 ? "" : "s"} lead${data.comercial.novosLeads === 1 ? "" : "s"}`,
    `• ${data.comercial.emNegociacao} em negociação`,
    `• ${data.comercial.vendasFechadas} venda${data.comercial.vendasFechadas === 1 ? "" : "s"} fechada${data.comercial.vendasFechadas === 1 ? "" : "s"}`,
    `• ${formatBRL(data.comercial.valorVendasFechadas)} em vendas`,
  ];

  if (data.atencaoPrincipal) {
    lines.push("", "⚠️ Ponto de atenção", data.atencaoPrincipal + ".");
  }

  lines.push(
    "",
    "🎯 Recomendação da Aura",
    data.comercial.aguardandoRetorno > 0
      ? "Priorize o follow-up dos leads parados e revise os custos dos projetos com prazo próximo."
      : "Continue de olho nos prazos e nas contas pendentes desta semana.",
    "",
    "Quer detalhar Financeiro, Comercial, Projetos ou Pendências?"
  );

  return lines.join("\n");
}

export function formatDailySummary(data: DailySummaryData, now: Date): string {
  const lines = [
    "🤖 Seu dia na Aura",
    `📅 ${now.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" })}`,
    "",
    `📅 ${data.compromissosHoje} compromisso${data.compromissosHoje === 1 ? "" : "s"} hoje`,
    `💰 ${formatBRL(data.aReceber)} para receber`,
    `🎥 ${data.projetosProximoDoPrazo} projeto${data.projetosProximoDoPrazo === 1 ? "" : "s"} próximo${data.projetosProximoDoPrazo === 1 ? "" : "s"} do prazo`,
    `🤝 ${data.leadsAguardandoRetorno} lead${data.leadsAguardandoRetorno === 1 ? "" : "s"} aguardando retorno`,
  ];

  if (data.atencaoPrincipal) {
    lines.push("", "⚠️ Principal atenção:", data.atencaoPrincipal + ".");
  }
  if (data.proximaAcao) {
    lines.push("", "🎯 Próxima ação:", data.proximaAcao);
  }

  return lines.join("\n");
}

export const UNKNOWN_COMMAND_REPLY = [
  "Ainda não consegui entender essa solicitação.",
  "",
  "Você pode perguntar, por exemplo:",
  "• Como foi minha semana?",
  "• Quanto tenho para receber?",
  "• Quais são minhas prioridades?",
  "• Como está meu financeiro?",
  "• Quais projetos estão atrasados?",
].join("\n");

export function formatFinancialDetail(data: WeeklyReportData): string {
  return [
    "💰 Financeiro",
    `• Recebido esta semana: ${formatBRL(data.financeiro.recebido)}`,
    `• A receber: ${formatBRL(data.financeiro.aReceber)}`,
    `• Despesas pagas esta semana: ${formatBRL(data.financeiro.despesasPagas)}`,
    `• Contas pendentes: ${formatBRL(data.financeiro.contasPendentes)}`,
    `• Lucro realizado esta semana: ${formatBRL(data.financeiro.lucroRealizado)}`,
  ].join("\n");
}

export function formatCommercialDetail(data: WeeklyReportData): string {
  return [
    "🤝 Comercial",
    `• ${data.comercial.novosLeads} novo(s) lead(s) esta semana`,
    `• ${data.comercial.emNegociacao} em negociação`,
    `• ${data.comercial.vendasFechadas} venda(s) fechada(s) — ${formatBRL(data.comercial.valorVendasFechadas)}`,
    `• ${data.comercial.aguardandoRetorno} aguardando retorno`,
  ].join("\n");
}

export function formatProjectDetail(data: WeeklyReportData): string {
  return [
    "🎥 Projetos",
    `• ${data.projetos.ativos} em andamento`,
    `• ${data.projetos.concluidos} concluído(s)`,
    `• ${data.projetos.proximoDoPrazo} próximo(s) do prazo`,
    `• ${data.projetos.atrasados} atrasado(s)`,
  ].join("\n");
}

export function formatPendingActionsList(urgente: AuraAction[], atencao: AuraAction[]): string {
  if (urgente.length === 0 && atencao.length === 0) {
    return "Tudo em ordem — não encontramos pendências prioritárias agora.";
  }
  const lines: string[] = ["🤖 Suas prioridades agora"];
  if (urgente.length > 0) {
    lines.push("", "🔴 Urgente");
    urgente.forEach((a) => lines.push(`• ${a.title}`));
  }
  if (atencao.length > 0) {
    lines.push("", "🟡 Atenção");
    atencao.forEach((a) => lines.push(`• ${a.title}`));
  }
  return lines.join("\n");
}

export const UNSUPPORTED_MESSAGE_REPLY =
  "No momento consigo entender mensagens de texto e áudio. Envie sua pergunta ou grave um áudio para mim.";

export const UNKNOWN_NUMBER_REPLY =
  "Este número ainda não está vinculado a uma empresa na Aura. Acesse Meu gerente Aura → WhatsApp para conectar.";

export const TRANSCRIPTION_NOT_CONFIGURED_REPLY =
  "Recebi seu áudio, mas a transcrição ainda não está configurada. Você pode enviar sua pergunta em texto ou concluir a configuração da IA.";

export function buildConfirmationPrompt(description: string): string {
  return [
    "Entendi que você deseja registrar isso:",
    `💰 ${description}`,
    "",
    "1 — Confirmar",
    "2 — Editar",
    "3 — Cancelar",
  ].join("\n");
}
