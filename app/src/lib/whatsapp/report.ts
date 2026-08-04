import { db } from "@/lib/db";
import { sumByType } from "@/lib/cfo";
import { computeActions, applyPreferences } from "@/lib/aura-actions";

const TIMEZONE = "America/Sao_Paulo";

// Início da semana (segunda-feira, 00:00) no fuso da empresa. Sem
// Intl.TZDate ainda estável, calculamos o offset manualmente a partir da
// hora local formatada — evita depender de UTC puro, que a spec proíbe
// (Fase 10 §11).
function startOfWeekInTimezone(now: Date): Date {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const year = Number(get("year"));
  const month = Number(get("month"));
  const day = Number(get("day"));
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const weekday = weekdayMap[get("weekday")] ?? 1;
  const daysSinceMonday = weekday === 0 ? 6 : weekday - 1;

  const localMidnight = new Date(Date.UTC(year, month - 1, day));
  localMidnight.setUTCDate(localMidnight.getUTCDate() - daysSinceMonday);
  return localMidnight;
}

export type WeeklyReportData = {
  periodStart: Date;
  periodEnd: Date;
  financeiro: {
    recebido: number;
    aReceber: number;
    despesasPagas: number;
    contasPendentes: number;
    lucroRealizado: number;
  };
  projetos: {
    ativos: number;
    concluidos: number;
    proximoDoPrazo: number;
    atrasados: number;
  };
  comercial: {
    novosLeads: number;
    emNegociacao: number;
    vendasFechadas: number;
    valorVendasFechadas: number;
    aguardandoRetorno: number;
  };
  agenda: {
    proximosCompromissos: number;
  };
  atencaoPrincipal: string | null;
};

export async function buildWeeklyReport(companyId: string, now: Date): Promise<WeeklyReportData> {
  const periodStart = startOfWeekInTimezone(now);
  const periodEnd = now;

  const [financeEntries, projects, leads, agendaEvents, documents, clients, preferences] =
    await Promise.all([
      db.financeEntry.findMany({ where: { companyId } }),
      db.project.findMany({
        where: { companyId },
        select: { id: true, title: true, status: true, value: true, endDate: true, team: true, createdAt: true },
      }),
      db.lead.findMany({
        where: { companyId },
        select: { id: true, name: true, stage: true, value: true, createdAt: true },
      }),
      db.agendaEvent.findMany({
        where: { companyId },
        select: { id: true, title: true, date: true },
      }),
      db.document.findMany({ where: { companyId }, select: { id: true, title: true, status: true } }),
      db.client.findMany({ where: { companyId }, select: { id: true, name: true, status: true } }),
      db.auraActionPreference.findMany({ where: { companyId } }),
    ]);

  const entriesNaSemana = financeEntries.filter((e) => e.date >= periodStart && e.date <= periodEnd);
  const recebido = sumByType(
    entriesNaSemana.filter((e) => e.paid),
    "receita"
  );
  const despesasPagas = sumByType(
    entriesNaSemana.filter((e) => e.paid),
    "despesa"
  );
  const aReceber = sumByType(
    financeEntries.filter((e) => !e.paid),
    "receita"
  );
  const contasPendentes = sumByType(
    financeEntries.filter((e) => !e.paid),
    "despesa"
  );

  const { urgente, atencao } = computeActions({
    now,
    financeEntries,
    projects,
    leads,
    clients,
    agendaEvents,
    documents,
  });
  const urgenteVisivel = applyPreferences(urgente, preferences, now);
  const atencaoVisivel = applyPreferences(atencao, preferences, now);

  const projetosAtivos = projects.filter((p) =>
    ["orcamento", "contratado", "em_producao"].includes(p.status)
  ).length;
  const projetosConcluidos = projects.filter((p) => p.status === "entregue").length;
  const projetosProximoDoPrazo = atencaoVisivel.filter((a) => a.entityType === "project").length;
  const projetosAtrasados = urgenteVisivel.filter(
    (a) => a.entityType === "project" && a.actionKey.startsWith("projeto_atrasado")
  ).length;

  const novosLeads = leads.filter((l) => l.createdAt >= periodStart).length;
  const emNegociacao = leads.filter((l) => l.stage === "proposta").length;
  // O schema não guarda quando um lead mudou de estágio (sem `closedAt`), só
  // quando foi criado — então "fechado nesta semana" é uma aproximação:
  // leads criados E já fechados dentro do período. Deixamos isso documentado
  // no relatório final pro usuário, não escondido.
  const fechadosNaSemana = leads.filter((l) => l.stage === "fechado" && l.createdAt >= periodStart);
  const vendasFechadas = fechadosNaSemana.length;
  const valorVendasFechadas = fechadosNaSemana.reduce((acc, l) => acc + (l.value ?? 0), 0);
  const aguardandoRetorno = [...urgenteVisivel, ...atencaoVisivel].filter(
    (a) => a.entityType === "lead"
  ).length;

  const proximosCompromissos = agendaEvents.filter((ev) => ev.date >= now).length;

  const atencaoPrincipal = urgenteVisivel[0]?.title ?? atencaoVisivel[0]?.title ?? null;

  return {
    periodStart,
    periodEnd,
    financeiro: { recebido, aReceber, despesasPagas, contasPendentes, lucroRealizado: recebido - despesasPagas },
    projetos: {
      ativos: projetosAtivos,
      concluidos: projetosConcluidos,
      proximoDoPrazo: projetosProximoDoPrazo,
      atrasados: projetosAtrasados,
    },
    comercial: {
      novosLeads,
      emNegociacao,
      vendasFechadas,
      valorVendasFechadas,
      aguardandoRetorno,
    },
    agenda: { proximosCompromissos },
    atencaoPrincipal,
  };
}

export type DailySummaryData = {
  compromissosHoje: number;
  aReceber: number;
  projetosProximoDoPrazo: number;
  leadsAguardandoRetorno: number;
  atencaoPrincipal: string | null;
  proximaAcao: string | null;
};

export async function buildDailySummary(companyId: string, now: Date): Promise<DailySummaryData> {
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  const [financeEntries, projects, leads, agendaEvents, documents, clients, preferences] =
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
      db.agendaEvent.findMany({
        where: { companyId, date: { gte: startOfDay, lt: endOfDay } },
        select: { id: true, title: true, date: true },
      }),
      db.document.findMany({ where: { companyId }, select: { id: true, title: true, status: true } }),
      db.client.findMany({ where: { companyId }, select: { id: true, name: true, status: true } }),
      db.auraActionPreference.findMany({ where: { companyId } }),
    ]);

  const { urgente, atencao } = computeActions({
    now,
    financeEntries,
    projects,
    leads,
    clients,
    agendaEvents: [],
    documents,
  });
  const urgenteVisivel = applyPreferences(urgente, preferences, now);
  const atencaoVisivel = applyPreferences(atencao, preferences, now);

  const aReceber = sumByType(
    financeEntries.filter((e) => !e.paid),
    "receita"
  );

  const top = urgenteVisivel[0] ?? atencaoVisivel[0] ?? null;

  return {
    compromissosHoje: agendaEvents.length,
    aReceber,
    projetosProximoDoPrazo: [...urgenteVisivel, ...atencaoVisivel].filter(
      (a) => a.entityType === "project"
    ).length,
    leadsAguardandoRetorno: [...urgenteVisivel, ...atencaoVisivel].filter(
      (a) => a.entityType === "lead"
    ).length,
    atencaoPrincipal: top?.title ?? null,
    proximaAcao: top?.suggestedAction ?? null,
  };
}
