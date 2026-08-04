import { formatBRL } from "@/components/StatCard";

type AgendaEventLite = { title: string; date: Date };

export function greeting(now: Date) {
  const hour = now.getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

export function buildDailyBriefing({
  now,
  userName,
  todaysEvents,
  receitaHoje,
  despesaHoje,
  overdueClientsCount,
}: {
  now: Date;
  userName: string;
  todaysEvents: AgendaEventLite[];
  receitaHoje: number;
  despesaHoje: number;
  overdueClientsCount: number;
}) {
  const firstName = userName.split(" ")[0];
  const parts: string[] = [`${greeting(now)}, ${firstName}.`];

  if (todaysEvents.length === 0) {
    parts.push("Você não tem nenhum evento agendado para hoje.");
  } else if (todaysEvents.length === 1) {
    const ev = todaysEvents[0];
    parts.push(
      `Hoje você tem "${ev.title}" às ${ev.date.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      })}.`
    );
  } else {
    const list = todaysEvents
      .map(
        (ev) =>
          `"${ev.title}" às ${ev.date.toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          })}`
      )
      .join(", ");
    parts.push(`Hoje você tem ${todaysEvents.length} compromissos: ${list}.`);
  }

  if (receitaHoje > 0 || despesaHoje > 0) {
    parts.push(
      `Até agora hoje: recebeu ${formatBRL(receitaHoje)} e gastou ${formatBRL(despesaHoje)}.`
    );
  }

  if (overdueClientsCount > 0) {
    parts.push(
      overdueClientsCount === 1
        ? "1 cliente está com pagamento atrasado — vale cobrar."
        : `${overdueClientsCount} clientes estão com pagamento atrasado — vale cobrar.`
    );
  }

  return parts.join(" ");
}

// Linha curta de resumo, priorizando urgências > o resto. Usada logo abaixo
// do briefing, com um link para a Central de Ações — não substitui o
// briefing, só aponta pra onde olhar primeiro.
export function buildCompanySummaryLine({
  urgenteCount,
  atencaoCount,
  topUrgenteTitle,
}: {
  urgenteCount: number;
  atencaoCount: number;
  topUrgenteTitle: string | null;
}): string | null {
  if (urgenteCount === 0 && atencaoCount === 0) return null;

  if (topUrgenteTitle) {
    const extra =
      urgenteCount > 1 ? ` (e mais ${urgenteCount - 1} outra${urgenteCount - 1 > 1 ? "s" : ""} urgência)` : "";
    return `Sua principal atenção agora: ${topUrgenteTitle}${extra}.`;
  }

  return `Você tem ${atencaoCount} ${atencaoCount === 1 ? "pendência" : "pendências"} que merece${atencaoCount === 1 ? "" : "m"} atenção nos próximos dias.`;
}
