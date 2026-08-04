"use client";

import { useActionState, useState } from "react";
import { signup, type FormState } from "@/app/actions/auth";
import { formatCPF, formatCNPJ } from "@/lib/document";

const initialState: FormState = {};

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signup, initialState);
  const [docType, setDocType] = useState<"cpf" | "cnpj">("cpf");
  const [docValue, setDocValue] = useState("");

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field label="Seu nome" name="name" type="text" placeholder="Ex: Rafael Lima" />
      <Field
        label="Nome da empresa"
        name="companyName"
        type="text"
        placeholder="Ex: RL Filmes"
      />

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-foreground-dim">
          Você tem CNPJ ou usa CPF?
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setDocType("cpf");
              setDocValue("");
            }}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
              docType === "cpf"
                ? "border-green bg-green-dim text-green"
                : "border-line text-foreground-dim hover:text-foreground"
            }`}
          >
            CPF
          </button>
          <button
            type="button"
            onClick={() => {
              setDocType("cnpj");
              setDocValue("");
            }}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
              docType === "cnpj"
                ? "border-green bg-green-dim text-green"
                : "border-line text-foreground-dim hover:text-foreground"
            }`}
          >
            CNPJ
          </button>
        </div>
        <input type="hidden" name="documentType" value={docType} />
        <input
          name="document"
          type="text"
          inputMode="numeric"
          required
          placeholder={docType === "cpf" ? "000.000.000-00" : "00.000.000/0000-00"}
          value={docValue}
          onChange={(e) =>
            setDocValue(
              docType === "cpf"
                ? formatCPF(e.target.value)
                : formatCNPJ(e.target.value)
            )
          }
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground-faint outline-none focus:border-green/50 transition-colors"
        />
      </div>

      <Field label="Email" name="email" type="email" placeholder="voce@email.com" />
      <Field label="Senha" name="password" type="password" placeholder="Mínimo 6 caracteres" />

      {state.error && (
        <p className="text-sm text-red-400 -mt-1">{state.error}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 w-full rounded-full bg-green text-[#04180d] font-semibold text-sm py-3 disabled:opacity-60 transition-transform active:scale-[0.98]"
      >
        {pending ? "Criando conta..." : "Criar minha conta"}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  type,
  placeholder,
}: {
  label: string;
  name: string;
  type: string;
  placeholder: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-foreground-dim">{label}</span>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        required
        className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground-faint outline-none focus:border-green/50 transition-colors"
      />
    </label>
  );
}
