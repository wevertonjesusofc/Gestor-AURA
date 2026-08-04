"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";

export type FormState = { error?: string };

const clientSchema = z.object({
  name: z.string().min(2, "Digite o nome do cliente"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional(),
});

export async function createClient(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const session = await requireSession();

  const parsed = clientSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  await db.client.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      companyId: session.user.companyId,
    },
  });

  revalidatePath("/clientes");
  revalidatePath("/dashboard");
  return {};
}

export async function updateClientStatus(id: string, status: string) {
  const session = await requireSession();

  await db.client.updateMany({
    where: { id, companyId: session.user.companyId },
    data: { status },
  });

  revalidatePath("/clientes");
}

export async function deleteClient(id: string) {
  const session = await requireSession();

  await db.client.deleteMany({
    where: { id, companyId: session.user.companyId },
  });

  revalidatePath("/clientes");
  revalidatePath("/dashboard");
}
