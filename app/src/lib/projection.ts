export function percentChange(atual: number, anterior: number): number | null {
  if (anterior === 0) return null;
  return ((atual - anterior) / Math.abs(anterior)) * 100;
}

export function projectMonthlyProfit({
  now,
  lucroRealizadoMes,
  pipelineNegociando,
}: {
  now: Date;
  lucroRealizadoMes: number;
  pipelineNegociando: number;
}) {
  const diaAtual = now.getDate();
  const diasNoMes = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const ritmoDiario = diaAtual > 0 ? lucroRealizadoMes / diaAtual : 0;
  const tendencia = ritmoDiario * diasNoMes;
  // negociações em andamento têm uma chance de fechar ainda este mês
  const bonusPipeline = pipelineNegociando * 0.4;

  return {
    projecao: tendencia + bonusPipeline,
    tendencia,
    bonusPipeline,
    diaAtual,
    diasNoMes,
  };
}
