"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { signIn } from "@/lib/auth";
import { onlyDigits, isValidCPF, isValidCNPJ } from "@/lib/document";

export type FormState = { error?: string };

const signupSchema = z
  .object({
    name: z.string().min(2, "Digite seu nome"),
    companyName: z.string().min(2, "Digite o nome da empresa"),
    email: z.string().email("Email inválido"),
    password: z.string().min(6, "A senha precisa ter pelo menos 6 caracteres"),
    documentType: z.enum(["cpf", "cnpj"]),
    document: z.string().min(11, "Documento inválido"),
  })
  .refine(
    (data) =>
      data.documentType === "cpf"
        ? isValidCPF(data.document)
        : isValidCNPJ(data.document),
    {
      message: "CPF ou CNPJ inválido.",
      path: ["document"],
    }
  );

export async function signup(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = signupSchema.safeParse({
    name: formData.get("name"),
    companyName: formData.get("companyName"),
    email: formData.get("email"),
    password: formData.get("password"),
    documentType: formData.get("documentType"),
    document: onlyDigits(String(formData.get("document") ?? "")),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const { name, companyName, email, password, documentType, document } =
    parsed.data;
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await db.user.findUnique({
    where: { email: normalizedEmail },
  });
  if (existing) {
    return { error: "Já existe uma conta com esse email." };
  }

  const existingDocument = await db.company.findUnique({ where: { document } });
  if (existingDocument) {
    return { error: "Esse CPF/CNPJ já está cadastrado." };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await db.company.create({
    data: {
      name: companyName,
      documentType,
      document,
      users: {
        create: {
          name,
          email: normalizedEmail,
          passwordHash,
          role: "owner",
        },
      },
    },
  });

  try {
    await signIn("credentials", {
      email: normalizedEmail,
      password,
      redirect: false,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return {
        error: "Conta criada, mas não foi possível entrar automaticamente. Faça login.",
      };
    }
    throw err;
  }

  redirect("/dashboard");
}

export async function login(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const email = formData.get("email");
  const password = formData.get("password");

  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return { error: "Preencha email e senha." };
  }

  try {
    await signIn("credentials", {
      email: email.toLowerCase().trim(),
      password,
      redirect: false,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: "Email ou senha inválidos." };
    }
    throw err;
  }

  redirect("/dashboard");
}
