"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { onlyDigits, isValidCPF, isValidCNPJ } from "@/lib/document";

export type FormState = { error?: string };

const leadSchema = z
  .object({
    name: z.string().min(2, "Digite o nome do lead"),
    email: z.string().email("Email inválido").optional().or(z.literal("")),
    phone: z.string().optional(),
    documentType: z.enum(["cpf", "cnpj", ""]).optional(),
    document: z.string().optional(),
    value: z.coerce.number().nonnegative().optional(),
    channel: z.string().optional(),
    adCost: z.coerce.number().nonnegative().optional(),
  })
  .refine(
    (data) => {
      if (!data.documentType || !data.document) return true;
      return data.documentType === "cpf"
        ? isValidCPF(data.document)
        : isValidCNPJ(data.document);
    },
    { message: "CPF ou CNPJ inválido.", path: ["document"] }
  );

export async function createLead(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const session = await requireSession();

  const rawValue = formData.get("value");
  const rawAdCost = formData.get("adCost");
  const rawDocumentType = String(formData.get("documentType") ?? "");
  const parsed = leadSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email") || "",
    phone: formData.get("phone") || undefined,
    documentType: rawDocumentType,
    document: onlyDigits(String(formData.get("document") ?? "")),
    value: rawValue ? rawValue : undefined,
    channel: formData.get("channel") || undefined,
    adCost: rawAdCost ? rawAdCost : undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  await db.lead.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      documentType: parsed.data.documentType || null,
      document: parsed.data.document || null,
      value: parsed.data.value ?? null,
      channel: parsed.data.channel || null,
      adCost: parsed.data.adCost ?? null,
      companyId: session.user.companyId,
    },
  });

  revalidatePath("/comercial");
  return {};
}

export async function updateLeadStage(id: string, stage: string) {
  const session = await requireSession();

  await db.lead.updateMany({
    where: { id, companyId: session.user.companyId },
    data: { stage },
  });

  revalidatePath("/comercial");
}

export async function deleteLead(id: string) {
  const session = await requireSession();

  await db.lead.deleteMany({
    where: { id, companyId: session.user.companyId },
  });

  revalidatePath("/comercial");
}

export async function convertLeadToClient(id: string) {
  const session = await requireSession();

  const lead = await db.lead.findFirst({
    where: { id, companyId: session.user.companyId },
  });
  if (!lead) return;

  const client = await db.client.create({
    data: {
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      companyId: session.user.companyId,
    },
  });

  if (lead.value != null && lead.value > 0) {
    await db.project.create({
      data: {
        title: `Negócio: ${lead.name}`,
        value: lead.value,
        status: "contratado",
        clientId: client.id,
        companyId: session.user.companyId,
      },
    });
  }

  await db.lead.update({ where: { id }, data: { stage: "fechado" } });

  revalidatePath("/comercial");
  revalidatePath("/clientes");
  revalidatePath("/projetos");
  revalidatePath("/financeiro");
  revalidatePath("/dashboard");
  redirect(`/clientes/${client.id}`);
}
