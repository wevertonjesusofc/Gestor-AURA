export interface ScheduledReportProvider {
  // Dispara o relatório semanal pra uma empresa específica (usado pelo
  // endpoint de cron, chamado externamente — Vercel Cron, um worker, etc.
  // Não depende de nenhum processo local rodando o tempo todo).
  sendWeeklyReport(companyId: string): Promise<void>;
}

const WEEKDAY_INDEX: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

// Decide se AGORA é a hora configurada de mandar o relatório dessa empresa,
// no fuso America/Sao_Paulo. O endpoint de cron chama isso pra cada empresa
// com weeklyReportEnabled=true.
export function isScheduledReportDue(params: {
  weeklyReportDay: string | null;
  weeklyReportHour: string | null;
  now: Date;
}): boolean {
  const { weeklyReportDay, weeklyReportHour, now } = params;
  if (!weeklyReportDay || !weeklyReportHour) return false;

  const targetWeekday = WEEKDAY_INDEX[weeklyReportDay.toLowerCase()];
  if (targetWeekday === undefined) return false;

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const weekdayShort = parts.find((p) => p.type === "weekday")?.value ?? "";
  const shortToIndex: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const currentWeekday = shortToIndex[weekdayShort];
  const currentHour = Number(parts.find((p) => p.type === "hour")?.value ?? "-1");
  const [targetHour] = weeklyReportHour.split(":").map(Number);

  return currentWeekday === targetWeekday && currentHour === targetHour;
}
