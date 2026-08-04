import Link from "next/link";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { StatCard, formatBRL } from "@/components/StatCard";
import { Orb } from "@/components/Orb";
import { buildDailyBriefing, buildCompanySummaryLine } from "@/lib/daily-briefing";
import { marginByGroup } from "@/lib/cfo";
import { generateInsights } from "@/lib/ceo-insights";
import { percentChange, projectMonthlyProfit } from "@/lib/projection";
import { computeActions, applyPreferences, type AuraAction } from "@/lib/aura-actions";

export default async function DashboardPage() {
  const session = await requireSession();
  const companyId = session.user.companyId;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  const [
    entriesThisMonth,
    entriesLastMonth,
    allEntries,
    todaysEvents,
    upcomingEvents,
    recentClients,
    allClients,
    leads,
    overdueClientsCount,
    projectsForActions,
    actionPreferences,
  ] = await Promise.all([
    db.financeEntry.findMany({
      where: { companyId, date: { gte: startOfMonth } },
    }),
    db.financeEntry.findMany({
      where: { companyId, date: { gte: startOfLastMonth, lt: startOfMonth } },
    }),
    db.financeEntry.findMany({ where: { companyId } }),
    db.agendaEvent.findMany({
      where: { companyId, date: { gte: startOfDay, lt: endOfDay } },
      orderBy: { date: "asc" },
    }),
    db.agendaEvent.findMany({
      where: { companyId, date: { gte: now } },
      orderBy: { date: "asc" },
      take: 5,
    }),
    db.client.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    db.client.findMany({
      where: { companyId },
      select: { id: true, name: true, status: true },
    }),
    db.lead.findMany({
      where: { companyId },
      select: { id: true, name: true, stage: true, createdAt: true, value: true },
    }),
    db.client.count({ where: { companyId, status: "atrasado" } }),
    db.project.findMany({
      where: { companyId },
      select: { id: true, title: true, status: true, value: true, endDate: true, team: true },
    }),
    db.auraActionPreference.findMany({ where: { companyId } }),
  ]);

  // lançamentos pendentes ("a pagar"/"a receber") ainda não contam como realizados
  const isRealized = (e: (typeof allEntries)[number]) => e.paid;
  const realizedThisMonth = entriesThisMonth.filter(isRealized);
  const realizedLastMonth = entriesLastMonth.filter(isRealized);
  const realizedAll = allEntries.filter(isRealized);

  const clientMargins = marginByGroup(realizedAll, allClients, "clientId");
  const insights = generateInsights({
    entriesThisMonth: realizedThisMonth,
    entriesLastMonth: realizedLastMonth,
    clientMargins,
    leads,
  });

  const sum = (list: typeof entriesThisMonth, type: string) =>
    list.filter((e) => e.type === type).reduce((acc, e) => acc + e.amount, 0);

  const receitaMes = sum(realizedThisMonth, "receita");
  const despesaMes = sum(realizedThisMonth, "despesa");
  const lucroMes = receitaMes - despesaMes;
  const totalRecebidoGeral = sum(realizedAll, "receita");
  const totalPagoGeral = sum(realizedAll, "despesa");
  const saldoTotal = totalRecebidoGeral - totalPagoGeral;
  const jaPagoRecebido = totalRecebidoGeral + totalPagoGeral;

  const receitaMesAnterior = sum(realizedLastMonth, "receita");
  const despesaMesAnterior = sum(realizedLastMonth, "despesa");
  const lucroMesAnterior = receitaMesAnterior - despesaMesAnterior;
  const variacaoReceita = percentChange(receitaMes, receitaMesAnterior);
  const variacaoLucro = percentChange(lucroMes, lucroMesAnterior);

  // mesma regra do "Valor em aberto" da página Comercial, pra bater certinho
  const negociacoesEmAndamento = leads.filter(
    (l) => l.stage !== "fechado" && l.stage !== "perdido"
  );
  const pipelineNegociando = negociacoesEmAndamento.reduce(
    (acc, l) => acc + (l.value ?? 0),
    0
  );
  const projecao = projectMonthlyProfit({
    now,
    lucroRealizadoMes: lucroMes,
    pipelineNegociando,
  });

  const todaysFinance = realizedThisMonth.filter(
    (e) => e.date >= startOfDay && e.date < endOfDay
  );
  const receitaHoje = sum(todaysFinance, "receita");
  const despesaHoje = sum(todaysFinance, "despesa");

  const briefing = buildDailyBriefing({
    now,
    userName: session.user.name ?? "",
    todaysEvents,
    receitaHoje,
    despesaHoje,
    overdueClientsCount,
  });

  const { urgente, atencao } = computeActions({
    now,
    financeEntries: allEntries,
    projects: projectsForActions,
    leads,
    clients: allClients,
    agendaEvents: [],
    documents: [],
  });
  const urgenteVisivel = applyPreferences(urgente, actionPreferences, now);
  const atencaoVisivel = applyPreferences(atencao, actionPreferences, now);

  const summaryLine = buildCompanySummaryLine({
    urgenteCount: urgenteVisivel.length,
    atencaoCount: atencaoVisivel.length,
    topUrgenteTitle: urgenteVisivel[0]?.title ?? null,
  });

  // Cards clicáveis de "Hoje na Aura": um pra agenda (dado direto, já
  // buscado acima) + até 3 agrupados por módulo a partir da Central de
  // Ações, priorizando quem tem urgência. Só aparece o que tem dado real.
  const MODULE_META: Record<string, { icon: string; label: string }> = {
    contas: { icon: "◐", label: "Contas" },
    projetos: { icon: "◱", label: "Projetos" },
    comercial: { icon: "◔", label: "Comercial" },
    clientes: { icon: "◍", label: "Clientes" },
    documentos: { icon: "▦", label: "Documentos" },
  };

  const actionsByModule = new Map<string, AuraAction[]>();
  for (const action of [...urgenteVisivel, ...atencaoVisivel]) {
    const list = actionsByModule.get(action.module) ?? [];
    list.push(action);
    actionsByModule.set(action.module, list);
  }

  const moduleCards = Array.from(actionsByModule.entries())
    .map(([moduleKey, items]) => {
      const meta = MODULE_META[moduleKey];
      if (!meta) return null;
      const urgent = items.some((i) => i.priority === "urgente");
      const top = items.find((i) => i.priority === "urgente") ?? items[0];
      return {
        key: moduleKey,
        icon: meta.icon,
        label: meta.label,
        headline: items.length === 1 ? top.title : `${items.length} pendências em ${meta.label.toLowerCase()}`,
        hint: items.length === 1 ? top.description : top.title,
        href: top.href,
        urgent,
      };
    })
    .filter((c): c is NonNullable<typeof c> => c !== null)
    .sort((a, b) => Number(b.urgent) - Number(a.urgent))
    .slice(0, 3);

  const agendaCard =
    todaysEvents.length > 0
      ? {
          key: "agenda",
          icon: "▤",
          label: "Agenda",
          headline:
            todaysEvents.length === 1
              ? "1 compromisso hoje"
              : `${todaysEvents.length} compromissos hoje`,
          hint: todaysEvents[0].title,
          href: "/agenda",
          urgent: false,
        }
      : null;

  const todayCards = [agendaCard, ...moduleCards].filter(
    (c): c is NonNullable<typeof c> => c !== null
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <span className="text-xs font-semibold text-green uppercase tracking-wide">
          Hoje na Aura
        </span>
        <div className="rounded-2xl border border-line bg-surface px-6 py-5 flex items-center gap-5">
          <Orb width={84} height={64} />
          <div className="flex flex-col gap-1.5">
            <p className="text-sm text-foreground-dim leading-relaxed">{briefing}</p>
            {summaryLine && (
              <p className="text-sm text-foreground leading-relaxed">
                {summaryLine}{" "}
                <Link href="/acoes" className="text-green font-medium hover:underline">
                  Ver todas as ações
                </Link>
              </p>
            )}
          </div>
        </div>

        {todayCards.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {todayCards.map((card) => (
              <Link
                key={card.key}
                href={card.href}
                className={`rounded-xl border p-4 transition-colors ${
                  card.urgent
                    ? "border-red-500/25 bg-red-500/5 hover:border-red-500/40"
                    : "border-line bg-surface hover:border-green/40"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-4 text-center text-[13px]">{card.icon}</span>
                  <span className="text-xs font-medium text-foreground-faint uppercase tracking-wide">
                    {card.label}
                  </span>
                </div>
                <p className="text-sm font-semibold leading-snug">{card.headline}</p>
                <p className="text-xs text-foreground-faint mt-1 truncate">{card.hint}</p>
              </Link>
            ))}
          </div>
        )}
      </div>

      {insights.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-green uppercase tracking-wide">
            A Aura percebeu
          </span>
          {insights.map((insight, i) => (
            <div
              key={i}
              className="rounded-xl border border-green/20 bg-green-dim px-4 py-3 text-sm text-foreground"
            >
              {insight}
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Receita do mês"
          value={formatBRL(receitaMes)}
          accent
          trendPercent={variacaoReceita}
        />
        <StatCard label="Despesa do mês" value={formatBRL(despesaMes)} />
        <StatCard
          label="Lucro do mês"
          value={formatBRL(lucroMes)}
          accent={lucroMes >= 0}
          trendPercent={variacaoLucro}
        />
        <StatCard label="Saldo total" value={formatBRL(saldoTotal)} />
      </div>

      <div className="grid grid-cols-1">
        <StatCard
          label="Já pago/recebido"
          value={formatBRL(jaPagoRecebido)}
          hint="Soma de tudo já processado, nos dois sentidos, desde o início"
        />
      </div>

      <div className="rounded-xl border border-green/20 bg-green-dim p-5 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-green uppercase tracking-wide mb-1">
            Previsão de lucro do mês
          </p>
          <p className="text-2xl font-bold tracking-tight">
            {formatBRL(projecao.projecao)}
          </p>
          <p className="text-xs text-foreground-dim mt-1">
            Baseado no ritmo até o dia {projecao.diaAtual} de {projecao.diasNoMes}
            {" + "}
            {negociacoesEmAndamento.length === 0
              ? "nenhum lead em aberto no funil"
              : `${negociacoesEmAndamento.length} lead${
                  negociacoesEmAndamento.length > 1 ? "s" : ""
                } em aberto no Comercial (${formatBRL(pipelineNegociando)} no funil)`}
            .
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-sm">Próximos eventos</h2>
            <Link href="/agenda" className="text-xs text-green font-medium">
              Ver agenda
            </Link>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="text-sm text-foreground-faint">
              Nenhum evento agendado.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {upcomingEvents.map((ev) => (
                <li key={ev.id} className="flex items-center justify-between text-sm">
                  <span className="font-medium">{ev.title}</span>
                  <span className="text-foreground-faint text-xs">
                    {ev.date.toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-sm">Últimos clientes</h2>
            <Link href="/clientes" className="text-xs text-green font-medium">
              Ver clientes
            </Link>
          </div>
          {recentClients.length === 0 ? (
            <p className="text-sm text-foreground-faint">
              Nenhum cliente cadastrado ainda.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {recentClients.map((c) => (
                <li key={c.id} className="flex items-center justify-between text-sm">
                  <span className="font-medium">{c.name}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      c.status === "ativo"
                        ? "bg-green-dim text-green"
                        : c.status === "atrasado"
                        ? "bg-red-500/10 text-red-400"
                        : "bg-white/5 text-foreground-faint"
                    }`}
                  >
                    {c.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
