"use client";

import { useActionState, useRef, useState } from "react";
import { createProject, type FormState } from "./actions";
import { formatCPF, formatCNPJ } from "@/lib/document";

const initialState: FormState = {};

export function ProjectForm({
  clients,
}: {
  clients: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(createProject, initialState);
  const [clientMode, setClientMode] = useState<"existing" | "new">(
    clients.length > 0 ? "existing" : "new"
  );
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
          name="title"
          type="text"
          placeholder="Título do projeto"
          required
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
        <input
          name="value"
          type="number"
          step="0.01"
          min="0"
          placeholder="Valor (R$, opcional)"
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setClientMode("existing")}
            disabled={clients.length === 0}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-40 ${
              clientMode === "existing"
                ? "border-green bg-green-dim text-green"
                : "border-line text-foreground-dim"
            }`}
          >
            Cliente já cadastrado
          </button>
          <button
            type="button"
            onClick={() => setClientMode("new")}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              clientMode === "new"
                ? "border-green bg-green-dim text-green"
                : "border-line text-foreground-dim"
            }`}
          >
            Novo cliente
          </button>
        </div>
        <input type="hidden" name="clientMode" value={clientMode} />

        {clientMode === "existing" ? (
          <select
            name="clientId"
            defaultValue=""
            className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm outline-none focus:border-green/50"
          >
            <option value="">Sem cliente vinculado</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        ) : (
          <div className="flex flex-col gap-3 rounded-lg border border-line p-3.5">
            <p className="text-xs text-foreground-faint">
              Esse projeto ainda não tem cliente no sistema. Preencha os
              dados abaixo — a Aura cadastra o cliente e já cria o card dele
              no Comercial.
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                name="clientName"
                type="text"
                placeholder="Nome do cliente"
                required={clientMode === "new"}
                className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
              />
              <input
                name="clientEmail"
                type="email"
                placeholder="Email (opcional)"
                className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
              />
              <input
                name="clientPhone"
                type="text"
                placeholder="Telefone (opcional)"
                className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
              />
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDocType(docType === "cpf" ? "" : "cpf");
                    setDocValue("");
                  }}
                  className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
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
                  className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                    docType === "cnpj"
                      ? "border-green bg-green-dim text-green"
                      : "border-line text-foreground-dim"
                  }`}
                >
                  CNPJ
                </button>
                <input
                  name="clientDocument"
                  type="text"
                  inputMode="numeric"
                  disabled={!docType}
                  placeholder={docType === "cpf" ? "CPF" : docType === "cnpj" ? "CNPJ" : "—"}
                  value={docValue}
                  onChange={(e) =>
                    setDocValue(
                      docType === "cpf"
                        ? formatCPF(e.target.value)
                        : formatCNPJ(e.target.value)
                    )
                  }
                  className="col-span-1 rounded-lg bg-background border border-line px-2 py-2 text-xs placeholder:text-foreground-faint outline-none focus:border-green/50 disabled:opacity-40"
                />
              </div>
              <input type="hidden" name="clientDocumentType" value={docType} />
            </div>
          </div>
        )}
      </div>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-full bg-green text-[#04180d] font-semibold text-sm px-5 py-2.5 disabled:opacity-60"
      >
        {pending ? "Salvando..." : "Adicionar projeto"}
      </button>
    </form>
  );
}
