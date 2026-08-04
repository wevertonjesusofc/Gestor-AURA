"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { sendWhatsAppText } from "@/lib/whatsapp/client";
import { normalizePhoneNumber } from "@/lib/whatsapp/phone";

export type FormState = { error?: string; success?: boolean };

const whatsappSchema = z.object({
  whatsappPhoneId: z.string().min(1, "Informe o ID do número de telefone"),
  whatsappAccessToken: z.string().min(1, "Informe o token de acesso"),
});

// Conexão manual — caminho avançado pra quem já tem um token gerado, ou pra
// testar antes do Embedded Signup estar configurado.
export async function connectWhatsapp(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const session = await requireSession();

  const parsed = whatsappSchema.safeParse({
    whatsappPhoneId: formData.get("whatsappPhoneId"),
    whatsappAccessToken: formData.get("whatsappAccessToken"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  await db.company.update({
    where: { id: session.user.companyId },
    data: {
      whatsappPhoneId: parsed.data.whatsappPhoneId,
      whatsappAccessToken: parsed.data.whatsappAccessToken,
      whatsappConnected: true,
      whatsappConnectedAt: new Date(),
    },
  });

  revalidatePath("/configuracoes/whatsapp");
  return { success: true };
}

export async function disconnectWhatsapp() {
  const session = await requireSession();

  await db.company.update({
    where: { id: session.user.companyId },
    data: {
      whatsappPhoneId: null,
      whatsappAccessToken: null,
      whatsappBusinessAccountId: null,
      whatsappConnected: false,
      whatsappConnectedAt: null,
    },
  });

  revalidatePath("/configuracoes/whatsapp");
}

const weeklyReportSchema = z.object({
  weeklyReportEnabled: z.boolean(),
  weeklyReportDay: z.string().optional(),
  weeklyReportHour: z.string().optional(),
  weeklyReportFormat: z.enum(["texto", "texto_audio"]),
  weeklyReportRecipient: z.string().optional(),
});

export async function saveWeeklyReportSettings(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const session = await requireSession();

  const parsed = weeklyReportSchema.safeParse({
    weeklyReportEnabled: formData.get("weeklyReportEnabled") === "true",
    weeklyReportDay: formData.get("weeklyReportDay") || undefined,
    weeklyReportHour: formData.get("weeklyReportHour") || undefined,
    weeklyReportFormat: formData.get("weeklyReportFormat") || "texto",
    weeklyReportRecipient: formData.get("weeklyReportRecipient") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  if (parsed.data.weeklyReportEnabled && !parsed.data.weeklyReportRecipient) {
    return { error: "Informe o número que vai receber o relatório." };
  }

  await db.company.update({
    where: { id: session.user.companyId },
    data: {
      weeklyReportEnabled: parsed.data.weeklyReportEnabled,
      weeklyReportDay: parsed.data.weeklyReportDay || null,
      weeklyReportHour: parsed.data.weeklyReportHour || null,
      weeklyReportFormat: parsed.data.weeklyReportFormat,
      weeklyReportRecipient: parsed.data.weeklyReportRecipient
        ? normalizePhoneNumber(parsed.data.weeklyReportRecipient)
        : null,
    },
  });

  revalidatePath("/configuracoes/whatsapp");
  return { success: true };
}

export type TestConnectionResult = { ok: boolean; message: string };

export async function testWhatsappConnection(): Promise<TestConnectionResult> {
  const session = await requireSession();

  const company = await db.company.findUnique({
    where: { id: session.user.companyId },
    select: { whatsappPhoneId: true, whatsappAccessToken: true, weeklyReportRecipient: true },
  });

  if (!company?.whatsappPhoneId || !company.whatsappAccessToken) {
    return { ok: false, message: "Conecte o WhatsApp antes de testar." };
  }
  if (!company.weeklyReportRecipient) {
    return {
      ok: false,
      message: "Informe um número destinatário em Relatório semanal antes de testar.",
    };
  }

  try {
    await sendWhatsAppText({
      phoneNumberId: company.whatsappPhoneId,
      accessToken: company.whatsappAccessToken,
      to: company.weeklyReportRecipient,
      text: "✅ Teste de conexão da Aura — se você recebeu essa mensagem, está tudo funcionando.",
    });
    return { ok: true, message: "Mensagem de teste enviada." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Falha ao enviar a mensagem de teste.",
    };
  }
}
