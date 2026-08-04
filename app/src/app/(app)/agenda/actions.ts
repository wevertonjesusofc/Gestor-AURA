"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";

export type FormState = { error?: string };

const eventSchema = z.object({
  title: z.string().min(2, "Digite um título"),
  date: z.string().min(1, "Escolha a data"),
  time: z.string().min(1, "Escolha o horário"),
  notes: z.string().optional(),
});

export async function createAgendaEvent(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const session = await requireSession();

  const parsed = eventSchema.safeParse({
    title: formData.get("title"),
    date: formData.get("date"),
    time: formData.get("time"),
    notes: formData.get("notes") ?? undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const { title, date, time, notes } = parsed.data;

  await db.agendaEvent.create({
    data: {
      title,
      date: new Date(`${date}T${time}`),
      notes: notes || null,
      companyId: session.user.companyId,
    },
  });

  revalidatePath("/agenda");
  revalidatePath("/dashboard");
  return {};
}

export async function deleteAgendaEvent(id: string) {
  const session = await requireSession();

  await db.agendaEvent.deleteMany({
    where: { id, companyId: session.user.companyId },
  });

  revalidatePath("/agenda");
  revalidatePath("/dashboard");
}
