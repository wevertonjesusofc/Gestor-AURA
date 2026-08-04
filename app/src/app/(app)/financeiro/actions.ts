"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { parseLocalDate } from "@/lib/dates";

export type FormState = { error?: string };

const entrySchema = z.object({
  type: z.enum(["receita", "despesa"]),
  description: z.string().min(2, "Digite uma descrição"),
  amount: z.coerce.number().positive("O valor precisa ser maior que zero"),
  date: z.string().min(1, "Escolha uma data"),
  category: z.enum(["fixo", "variavel"]),
  payeeType: z.enum(["freelancer", "equipamento", "outro"]).optional(),
  clientId: z.string().optional(),
  projectId: z.string().optional(),
  paid: z.enum(["true", "false"]).optional(),
});

export async function createFinanceEntry(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const session = await requireSession();

  const parsed = entrySchema.safeParse({
    type: formData.get("type"),
    description: formData.get("description"),
    amount: formData.get("amount"),
    date: formData.get("date"),
    category: formData.get("category") || "variavel",
    payeeType: formData.get("payeeType") || "outro",
    clientId: formData.get("clientId") || undefined,
    projectId: formData.get("projectId") || undefined,
    paid: formData.get("paid") || "true",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const paid = parsed.data.paid !== "false";

  await db.financeEntry.create({
    data: {
      type: parsed.data.type,
      description: parsed.data.description,
      amount: parsed.data.amount,
      date: parseLocalDate(parsed.data.date),
      category: parsed.data.category,
      payeeType: parsed.data.type === "despesa" ? parsed.data.payeeType ?? "outro" : "outro",
      clientId: parsed.data.clientId || null,
      projectId: parsed.data.projectId || null,
      paid,
      dueDate: !paid ? parseLocalDate(parsed.data.date) : null,
      companyId: session.user.companyId,
    },
  });

  revalidatePath("/financeiro");
  revalidatePath("/financeiro/inteligente");
  revalidatePath("/contas");
  revalidatePath("/dashboard");
  return {};
}

export async function deleteFinanceEntry(id: string) {
  const session = await requireSession();

  await db.financeEntry.deleteMany({
    where: { id, companyId: session.user.companyId },
  });

  revalidatePath("/financeiro");
  revalidatePath("/contas");
  revalidatePath("/dashboard");
}

export async function markExpensePaid(id: string) {
  const session = await requireSession();

  await db.financeEntry.updateMany({
    where: { id, companyId: session.user.companyId },
    data: { paid: true, date: new Date() },
  });

  revalidatePath("/financeiro");
  revalidatePath("/contas");
  revalidatePath("/dashboard");
}
