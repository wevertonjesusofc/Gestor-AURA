"use client";

import { useActionState, useRef, useState } from "react";
import { createDocument, type FormState } from "./actions";

const initialState: FormState = {};

const TYPES = [
  { value: "contrato", label: "Contrato" },
  { value: "nota_fiscal", label: "Nota fiscal" },
  { value: "outro", label: "Outro" },
];

export function DocumentForm({
  clients,
  projects,
}: {
  clients: { id: string; name: string }[];
  projects: { id: string; title: string }[];
}) {
  const [state, formAction, pending] = useActionState(createDocument, initialState);
  const [type, setType] = useState("contrato");
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={(fd) => {
        formAction(fd);
        formRef.current?.reset();
        setType("contrato");
      }}
      className="rounded-xl border border-line bg-surface p-5 flex flex-col gap-4"
    >
      <div className="grid sm:grid-cols-3 gap-2">
        {TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setType(t.value)}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
              type === t.value
                ? "border-green bg-green-dim text-green"
                : "border-line text-foreground-dim"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <input type="hidden" name="type" value={type} />

      <input
        name="title"
        type="text"
        placeholder="Título do documento"
        required
        className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
      />

      <div className="grid sm:grid-cols-2 gap-3">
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
        <select
          name="projectId"
          defaultValue=""
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm outline-none focus:border-green/50"
        >
          <option value="">Sem projeto vinculado</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-foreground-dim">
          Arquivo — PDF, JPG, PNG ou WEBP (opcional)
        </span>
        <input
          name="file"
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm text-foreground-dim file:mr-3 file:rounded-md file:border-0 file:bg-green-dim file:text-green file:px-3 file:py-1.5 file:text-xs file:font-semibold outline-none focus:border-green/50"
        />
      </label>

      <textarea
        name="content"
        placeholder="Notas, texto do contrato, ou link do arquivo (opcional)"
        rows={3}
        className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50 resize-none"
      />

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-full bg-green text-[#04180d] font-semibold text-sm px-5 py-2.5 disabled:opacity-60"
      >
        {pending ? "Salvando..." : "Adicionar documento"}
      </button>
    </form>
  );
}
