"use client";

import { useActionState, useRef, useState } from "react";
import { createLead, type FormState } from "./actions";
import { formatCPF, formatCNPJ } from "@/lib/document";

const initialState: FormState = {};

export function LeadForm() {
  const [state, formAction, pending] = useActionState(createLead, initialState);
  const [docType, setDocType] = useState<"cpf" | "cnpj" | "">("");
  const [docValue, setDocValue] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={(fd) => {
        formAction(fd);
        formRef.current?.reset();
        setDocType("");
        setDocValue("");
      }}
      className="rounded-xl border border-line bg-surface p-5 flex flex-col gap-4"
    >
      <div className="grid sm:grid-cols-2 gap-3">
        <input
          name="name"
          type="text"
          placeholder="Nome do lead"
          required
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
        <input
          name="value"
          type="number"
          step="0.01"
          min="0"
          placeholder="Valor estimado (R$)"
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
        <input
          name="email"
          type="email"
          placeholder="Email (opcional)"
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
        <input
          name="phone"
          type="text"
          placeholder="Telefone (opcional)"
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
        <input
          name="channel"
          type="text"
          placeholder="Canal de origem (ex: Instagram Ads)"
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
        <input
          name="adCost"
          type="number"
          step="0.01"
          min="0"
          placeholder="Custo pra gerar esse lead (R$, opcional)"
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-foreground-dim">
          CPF ou CNPJ (opcional)
        </span>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setDocType(docType === "cpf" ? "" : "cpf");
              setDocValue("");
            }}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              docType === "cpf"
                ? "border-green bg-green-dim text-green"
                : "border-line text-foreground-dim"
            }`}
          >
            CPF
          </button>
          <button
            type="button"
            onClick={() => {
              setDocType(docType === "cnpj" ? "" : "cnpj");
              setDocValue("");
            }}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              docType === "cnpj"
                ? "border-green bg-green-dim text-green"
                : "border-line text-foreground-dim"
            }`}
          >
            CNPJ
          </button>
          <input
            name="document"
            type="text"
            inputMode="numeric"
            disabled={!docType}
            placeholder={
              docType === "cpf"
                ? "000.000.000-00"
                : docType === "cnpj"
                ? "00.000.000/0000-00"
                : "Selecione um tipo"
            }
            value={docValue}
            onChange={(e) =>
              setDocValue(
                docType === "cpf"
                  ? formatCPF(e.target.value)
                  : formatCNPJ(e.target.value)
              )
            }
            className="col-span-1 rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50 disabled:opacity-40"
          />
        </div>
        <input type="hidden" name="documentType" value={docType} />
      </div>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-full bg-green text-[#04180d] font-semibold text-sm px-5 py-2.5 disabled:opacity-60"
      >
        {pending ? "Salvando..." : "Adicionar lead"}
      </button>
    </form>
  );
}
