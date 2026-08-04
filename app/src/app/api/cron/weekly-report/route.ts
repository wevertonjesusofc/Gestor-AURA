import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { isScheduledReportDue } from "@/lib/whatsapp/scheduled-report";
import { buildWeeklyReport } from "@/lib/whatsapp/report";
import { formatWeeklyReport } from "@/lib/whatsapp/response";
import { sendWhatsAppText } from "@/lib/whatsapp/client";

// Pensada pra ser chamada por um agendador externo (Vercel Cron, um worker,
// etc.) — não depende de nenhum processo local rodando o tempo todo. Sem
// CRON_SECRET configurado, recusa a chamada (evita qualquer um disparar
// relatórios pra todo mundo).
export async function GET(request: NextRequest) {
  const expectedSecret = process.env.CRON_SECRET;
  if (!expectedSecret) {
    return NextResponse.json({ error: "CRON_SECRET não configurado" }, { status: 500 });
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: "não autorizado" }, { status: 401 });
  }

  const now = new Date();
  const companies = await db.company.findMany({
    where: { weeklyReportEnabled: true, whatsappConnected: true },
    select: {
      id: true,
      weeklyReportDay: true,
      weeklyReportHour: true,
      weeklyReportRecipient: true,
      whatsappPhoneId: true,
      whatsappAccessToken: true,
    },
  });

  let sent = 0;
  const errors: string[] = [];

  for (const company of companies) {
    const due = isScheduledReportDue({
      weeklyReportDay: company.weeklyReportDay,
      weeklyReportHour: company.weeklyReportHour,
      now,
    });
    if (!due || !company.whatsappPhoneId || !company.whatsappAccessToken) continue;
    if (!company.weeklyReportRecipient) continue;

    try {
      const data = await buildWeeklyReport(company.id, now);
      const text = formatWeeklyReport(data);

      await sendWhatsAppText({
        phoneNumberId: company.whatsappPhoneId,
        accessToken: company.whatsappAccessToken,
        to: company.weeklyReportRecipient,
        text,
      });
      sent += 1;
    } catch (err) {
      errors.push(`${company.id}: ${err instanceof Error ? err.message : "erro desconhecido"}`);
    }
  }

  return NextResponse.json({ checked: companies.length, sent, errors });
}
