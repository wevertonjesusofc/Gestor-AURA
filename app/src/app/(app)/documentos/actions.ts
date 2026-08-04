"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import path from "node:path";
import fs from "node:fs/promises";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";

export type FormState = { error?: string };

const documentSchema = z.object({
  title: z.string().min(2, "Digite um título"),
  type: z.enum(["contrato", "nota_fiscal", "outro"]),
  content: z.string().optional(),
  clientId: z.string().optional(),
  projectId: z.string().optional(),
});

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const ALLOWED_FILE_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function saveUploadedFile(
  file: File
): Promise<{ fileUrl: string; fileName: string }> {
  const ext = ALLOWED_FILE_TYPES[file.type];
  if (!ext) {
    throw new Error("Envie um PDF, JPG, PNG ou WEBP.");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("O arquivo precisa ter até 10MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const safeName = `${randomUUID()}.${ext}`;
  const uploadDir = path.join(
    /* turbopackIgnore: true */ process.cwd(),
    "public",
    "uploads",
    "documents"
  );
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, safeName), buffer);

  return { fileUrl: `/uploads/documents/${safeName}`, fileName: file.name };
}

export async function createDocument(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const session = await requireSession();

  const parsed = documentSchema.safeParse({
    title: formData.get("title"),
    type: formData.get("type") || "outro",
    content: formData.get("content") || undefined,
    clientId: formData.get("clientId") || undefined,
    projectId: formData.get("projectId") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const file = formData.get("file");
  let uploaded: { fileUrl: string; fileName: string } | null = null;
  if (file instanceof File && file.size > 0) {
    try {
      uploaded = await saveUploadedFile(file);
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : "Erro ao enviar arquivo.",
      };
    }
  }

  await db.document.create({
    data: {
      title: parsed.data.title,
      type: parsed.data.type,
      content: parsed.data.content || null,
      fileUrl: uploaded?.fileUrl ?? null,
      fileName: uploaded?.fileName ?? null,
      clientId: parsed.data.clientId || null,
      projectId: parsed.data.projectId || null,
      companyId: session.user.companyId,
    },
  });

  revalidatePath("/documentos");
  return {};
}

export type SaveDocumentFromChatResult = { reply: string; saved: boolean };

export async function saveDocumentFromChat(
  formData: FormData
): Promise<SaveDocumentFromChatResult> {
  const session = await requireSession();

  const file = formData.get("file");
  const caption = String(formData.get("caption") ?? "").trim();

  if (!(file instanceof File) || file.size === 0) {
    return { reply: "Não recebi nenhum arquivo. Tente anexar de novo.", saved: false };
  }

  let uploaded: { fileUrl: string; fileName: string };
  try {
    uploaded = await saveUploadedFile(file);
  } catch (err) {
    return {
      reply: err instanceof Error ? err.message : "Não consegui salvar o arquivo.",
      saved: false,
    };
  }

  const lower = caption.toLowerCase();
  const type = /nota fiscal|\bnf\b|nfe/.test(lower)
    ? "nota_fiscal"
    : /contrato/.test(lower)
    ? "contrato"
    : "outro";
  const title = caption || uploaded.fileName;

  await db.document.create({
    data: {
      title,
      type,
      content: caption || null,
      fileUrl: uploaded.fileUrl,
      fileName: uploaded.fileName,
      companyId: session.user.companyId,
    },
  });

  revalidatePath("/documentos");
  return { reply: `Salvei "${title}" em Documentos. ✓`, saved: true };
}

export async function updateDocumentStatus(id: string, status: string) {
  const session = await requireSession();

  await db.document.updateMany({
    where: { id, companyId: session.user.companyId },
    data: { status },
  });

  revalidatePath("/documentos");
}

export async function deleteDocument(id: string) {
  const session = await requireSession();

  await db.document.deleteMany({
    where: { id, companyId: session.user.companyId },
  });

  revalidatePath("/documentos");
}
