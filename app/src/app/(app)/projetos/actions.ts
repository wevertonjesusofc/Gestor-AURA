"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { parseLocalDate } from "@/lib/dates";
import { onlyDigits, isValidCPF, isValidCNPJ } from "@/lib/document";

export type FormState = { error?: string };

const projectSchema = z
  .object({
    title: z.string().min(2, "Digite o título do projeto"),
    clientMode: z.enum(["existing", "new"]),
    clientId: z.string().optional(),
    clientName: z.string().optional(),
    clientEmail: z.string().email("Email do cliente inválido").optional().or(z.literal("")),
    clientPhone: z.string().optional(),
    clientDocumentType: z.enum(["cpf", "cnpj", ""]).optional(),
    clientDocument: z.string().optional(),
    value: z.coerce.number().nonnegative().optional(),
  })
  .refine((data) => data.clientMode !== "new" || (data.clientName?.trim().length ?? 0) >= 2, {
    message: "Digite o nome do cliente",
    path: ["clientName"],
  })
  .refine(
    (data) => {
      if (!data.clientDocumentType || !data.clientDocument) return true;
      return data.clientDocumentType === "cpf"
        ? isValidCPF(data.clientDocument)
        : isValidCNPJ(data.clientDocument);
    },
    { message: "CPF ou CNPJ do cliente inválido.", path: ["clientDocument"] }
  );

export async function createProject(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const session = await requireSession();
  const companyId = session.user.companyId;

  const rawValue = formData.get("value");
  const rawDocumentType = String(formData.get("clientDocumentType") ?? "");
  const parsed = projectSchema.safeParse({
    title: formData.get("title"),
    clientMode: formData.get("clientMode") || "existing",
    clientId: formData.get("clientId") || undefined,
    clientName: formData.get("clientName") || undefined,
    clientEmail: formData.get("clientEmail") || "",
    clientPhone: formData.get("clientPhone") || undefined,
    clientDocumentType: rawDocumentType,
    clientDocument: onlyDigits(String(formData.get("clientDocument") ?? "")),
    value: rawValue ? rawValue : undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  let clientId = parsed.data.clientId || null;

  if (parsed.data.clientMode === "new") {
    const client = await db.client.create({
      data: {
        name: parsed.data.clientName!.trim(),
        email: parsed.data.clientEmail || null,
        phone: parsed.data.clientPhone || null,
        companyId,
      },
    });
    clientId = client.id;

    await db.lead.create({
      data: {
        name: client.name,
        email: parsed.data.clientEmail || null,
        phone: parsed.data.clientPhone || null,
        documentType: parsed.data.clientDocumentType || null,
        document: parsed.data.clientDocument || null,
        value: parsed.data.value ?? null,
        stage: "fechado",
        companyId,
      },
    });
  }

  await db.project.create({
    data: {
      title: parsed.data.title,
      clientId,
      value: parsed.data.value ?? null,
      companyId,
    },
  });

  revalidatePath("/projetos");
  revalidatePath("/dashboard");
  revalidatePath("/clientes");
  revalidatePath("/comercial");
  return {};
}

export async function updateProject(
  id: string,
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const session = await requireSession();

  const rawValue = formData.get("value");
  const parsed = projectSchema.safeParse({
    title: formData.get("title"),
    clientId: formData.get("clientId") || undefined,
    value: rawValue ? rawValue : undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const project = await db.project.findFirst({
    where: { id, companyId: session.user.companyId },
    select: { clientId: true },
  });
  if (!project) {
    return { error: "Projeto não encontrado." };
  }

  await db.project.update({
    where: { id },
    data: {
      title: parsed.data.title,
      clientId: parsed.data.clientId || null,
      value: parsed.data.value ?? null,
    },
  });

  revalidatePath("/projetos");
  revalidatePath(`/projetos/${id}`);
  revalidatePath("/dashboard");
  if (project.clientId) revalidatePath(`/clientes/${project.clientId}`);
  if (parsed.data.clientId && parsed.data.clientId !== project.clientId) {
    revalidatePath(`/clientes/${parsed.data.clientId}`);
  }
  return {};
}

export async function updateProjectStatus(id: string, status: string) {
  const session = await requireSession();

  await db.project.updateMany({
    where: { id, companyId: session.user.companyId },
    data: { status },
  });

  revalidatePath("/projetos");
}

export async function deleteProject(id: string) {
  const session = await requireSession();

  await db.project.deleteMany({
    where: { id, companyId: session.user.companyId },
  });

  revalidatePath("/projetos");
  revalidatePath("/dashboard");
}

const productionSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  team: z.string().optional(),
  equipment: z.string().optional(),
});

export type ProductionFormState = { error?: string };

export async function updateProjectProduction(
  id: string,
  _prevState: ProductionFormState,
  formData: FormData
): Promise<ProductionFormState> {
  const session = await requireSession();

  const parsed = productionSchema.safeParse({
    startDate: formData.get("startDate") || undefined,
    endDate: formData.get("endDate") || undefined,
    team: formData.get("team") || undefined,
    equipment: formData.get("equipment") || undefined,
  });

  if (!parsed.success) {
    return { error: "Dados inválidos." };
  }

  await db.project.updateMany({
    where: { id, companyId: session.user.companyId },
    data: {
      startDate: parsed.data.startDate ? parseLocalDate(parsed.data.startDate) : null,
      endDate: parsed.data.endDate ? parseLocalDate(parsed.data.endDate) : null,
      team: parsed.data.team || null,
      equipment: parsed.data.equipment || null,
    },
  });

  revalidatePath(`/projetos/${id}`);
  return {};
}

export async function addChecklistItem(projectId: string, title: string) {
  const session = await requireSession();

  const project = await db.project.findFirst({
    where: { id: projectId, companyId: session.user.companyId },
    select: { id: true },
  });
  if (!project) return;

  await db.checklistItem.create({
    data: { title, projectId },
  });

  revalidatePath(`/projetos/${projectId}`);
}

export async function toggleChecklistItem(
  id: string,
  projectId: string,
  done: boolean
) {
  const session = await requireSession();

  await db.checklistItem.updateMany({
    where: { id, project: { companyId: session.user.companyId } },
    data: { done },
  });

  revalidatePath(`/projetos/${projectId}`);
}

export async function deleteChecklistItem(id: string, projectId: string) {
  const session = await requireSession();

  await db.checklistItem.deleteMany({
    where: { id, project: { companyId: session.user.companyId } },
  });

  revalidatePath(`/projetos/${projectId}`);
}

const paymentSchema = z.object({
  amount: z.coerce.number().positive("O valor precisa ser maior que zero"),
  date: z.string().min(1, "Escolha uma data"),
  received: z.enum(["true", "false"]).optional(),
});

export type PaymentFormState = { error?: string };

export async function registerPayment(
  projectId: string,
  _prevState: PaymentFormState,
  formData: FormData
): Promise<PaymentFormState> {
  const session = await requireSession();

  const parsed = paymentSchema.safeParse({
    amount: formData.get("amount"),
    date: formData.get("date"),
    received: formData.get("received") || "true",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const project = await db.project.findFirst({
    where: { id: projectId, companyId: session.user.companyId },
    select: { id: true, title: true, clientId: true },
  });
  if (!project) {
    return { error: "Projeto não encontrado." };
  }

  const paid = parsed.data.received !== "false";

  await db.financeEntry.create({
    data: {
      type: "receita",
      description: `Pagamento — ${project.title}`,
      amount: parsed.data.amount,
      date: parseLocalDate(parsed.data.date),
      category: "variavel",
      paid,
      dueDate: !paid ? parseLocalDate(parsed.data.date) : null,
      clientId: project.clientId,
      projectId: project.id,
      companyId: session.user.companyId,
    },
  });

  revalidatePath(`/projetos/${projectId}`);
  revalidatePath("/financeiro");
  revalidatePath("/financeiro/inteligente");
  revalidatePath("/contas");
  revalidatePath("/dashboard");
  if (project.clientId) revalidatePath(`/clientes/${project.clientId}`);
  return {};
}

export async function markPaymentReceived(id: string, projectId: string) {
  const session = await requireSession();

  const entry = await db.financeEntry.updateMany({
    where: { id, companyId: session.user.companyId, type: "receita" },
    data: { paid: true, date: new Date() },
  });
  if (entry.count === 0) return;

  const project = await db.project.findFirst({
    where: { id: projectId, companyId: session.user.companyId },
    select: { clientId: true },
  });

  revalidatePath(`/projetos/${projectId}`);
  revalidatePath("/financeiro");
  revalidatePath("/financeiro/inteligente");
  revalidatePath("/contas");
  revalidatePath("/dashboard");
  if (project?.clientId) revalidatePath(`/clientes/${project.clientId}`);
}
