import { formatBRL } from "@/components/StatCard";

type Entry = { type: string; amount: number };
type ClientMargin = { name: string; margem: number };
type LeadLite = { stage: string; createdAt: Date };

export function generateInsights({
  entriesThisMonth,
  entriesLastMonth,
  clientMargins,
  leads,
}: {
  entriesThisMonth: Entry[];
  entriesLastMonth: Entry[];
  clientMargins: ClientMargin[];
  leads: LeadLite[];
}): string[] {
  const insights: string[] = [];

  const sum = (list: Entry[], type: string) =>
    list.filter((e) => e.type === type).reduce((acc, e) => acc + e.amount, 0);

  const receitaAtual = sum(entriesThisMonth, "receita");
  const despesaAtual = sum(entriesThisMonth, "despesa");
  const lucroAtual = receitaAtual - despesaAtual;
  const margemAtual = receitaAtual > 0 ? lucroAtual / receitaAtual : 0;

  const receitaAnterior = sum(entriesLastMonth, "receita");
  const despesaAnterior = sum(entriesLastMonth, "despesa");
  const lucroAnterior = receitaAnterior - despesaAnterior;
  const margemAnterior = receitaAnterior > 0 ? lucroAnterior / receitaAnterior : 0;

  if (receitaAnterior > 0) {
    const variacaoReceita = ((receitaAtual - receitaAnterior) / receitaAnterior) * 100;
    if (variacaoReceita >= 15) {
      insights.push(
        `Seu faturamento cresceu ${variacaoReceita.toFixed(0)}% em relação ao mês passado.`
      );
    } else if (variacaoReceita <= -15) {
      insights.push(
        `Seu faturamento caiu ${Math.abs(variacaoReceita).toFixed(0)}% em relação ao mês passado.`
      );
    }
  }

  if (receitaAnterior > 0 && receitaAtual > 0) {
    const variacaoMargem = (margemAtual - margemAnterior) * 100;
    if (variacaoMargem <= -10) {
      insights.push(
        `Sua margem de lucro caiu ${Math.abs(variacaoMargem).toFixed(0)} pontos percentuais — vale revisar seus custos.`
      );
    }
  }

  const clientesNegativos = clientMargins.filter((c) => c.margem < 0);
  if (clientesNegativos.length > 0) {
    const pior = clientesNegativos.sort((a, b) => a.margem - b.margem)[0];
    insights.push(
      clientesNegativos.length === 1
        ? `O cliente ${pior.name} está gerando prejuízo de ${formatBRL(Math.abs(pior.margem))}.`
        : `${clientesNegativos.length} clientes estão gerando prejuízo — o pior é ${pior.name}, com ${formatBRL(Math.abs(pior.margem))}.`
    );
  }

  const now = new Date();
  const seteDiasAtras = new Date(now);
  seteDiasAtras.setDate(seteDiasAtras.getDate() - 7);
  const leadsParados = leads.filter(
    (l) => (l.stage === "contato" || l.stage === "proposta") && l.createdAt < seteDiasAtras
  );
  if (leadsParados.length > 0) {
    insights.push(
      leadsParados.length === 1
        ? "1 lead está parado no funil há mais de 7 dias — vale um follow-up."
        : `${leadsParados.length} leads estão parados no funil há mais de 7 dias — vale um follow-up.`
    );
  }

  return insights;
}
