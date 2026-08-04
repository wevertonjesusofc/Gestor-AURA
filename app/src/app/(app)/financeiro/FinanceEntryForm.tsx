"use client";

import { useActionState, useRef, useState } from "react";
import { createFinanceEntry, type FormState } from "./actions";
import { toLocalDateInputValue } from "@/lib/dates";

const initialState: FormState = {};

function todayISO() {
  return toLocalDateInputValue(new Date());
}

export function FinanceEntryForm({
  clients,
  projects,
}: {
  clients: { id: string; name: string }[];
  projects: { id: string; title: string }[];
}) {
  const [state, formAction, pending] = useActionState(
    createFinanceEntry,
    initialState
  );
  const [type, setType] = useState<"receita" | "despesa">("receita");
  const [category, setCategory] = useState<"fixo" | "variavel">("variavel");
  const [payeeType, setPayeeType] = useState<"freelancer" | "equipamento" | "outro">(
    "outro"
  );
  const [paid, setPaid] = useState(true);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={(fd) => {
        formAction(fd);
        formRef.current?.reset();
        setCategory("variavel");
        setPayeeType("outro");
        setPaid(true);
      }}
      className="rounded-xl border border-line bg-surface p-5 flex flex-col gap-4"
    >
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setType("receita")}
          className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
            type === "receita"
              ? "border-green bg-green-dim text-green"
              : "border-line text-foreground-dim"
          }`}
        >
          Receita
        </button>
        <button
          type="button"
          onClick={() => setType("despesa")}
          className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
            type === "despesa"
              ? "border-red-400/50 bg-red-500/10 text-red-400"
              : "border-line text-foreground-dim"
          }`}
        >
          Despesa
        </button>
      </div>
      <input type="hidden" name="type" value={type} />

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setPaid(true)}
          className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
            paid
              ? "border-green bg-green-dim text-green"
              : "border-line text-foreground-dim"
          }`}
        >
          {type === "receita" ? "Já recebi" : "Já paguei"}
        </button>
        <button
          type="button"
          onClick={() => setPaid(false)}
          className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
            !paid
              ? "border-yellow-400/50 bg-yellow-500/10 text-yellow-400"
              : "border-line text-foreground-dim"
          }`}
        >
          {type === "receita" ? "Vou receber depois" : "Ainda vou pagar"}
        </button>
        <input type="hidden" name="paid" value={String(paid)} />
      </div>

      {type === "despesa" && (
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { value: "freelancer", label: "Freelancer" },
              { value: "equipamento", label: "Equipamento" },
              { value: "outro", label: "Outro" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setPayeeType(opt.value)}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                payeeType === opt.value
                  ? "border-green bg-green-dim text-green"
                  : "border-line text-foreground-dim"
              }`}
            >
              {opt.label}
            </button>
          ))}
          <input type="hidden" name="payeeType" value={payeeType} />
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-3">
        <input
          name="description"
          type="text"
          placeholder="Descrição"
          required
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
        <input
          name="amount"
          type="number"
          step="0.01"
          min="0"
          placeholder="Valor (R$)"
          required
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
        <input
          name="date"
          type="date"
          defaultValue={todayISO()}
          required
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm outline-none focus:border-green/50"
        />
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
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
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setCategory("variavel")}
            className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              category === "variavel"
                ? "border-green bg-green-dim text-green"
                : "border-line text-foreground-dim"
            }`}
          >
            Variável
          </button>
          <button
            type="button"
            onClick={() => setCategory("fixo")}
            className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              category === "fixo"
                ? "border-green bg-green-dim text-green"
                : "border-line text-foreground-dim"
            }`}
          >
            Fixo
          </button>
        </div>
        <input type="hidden" name="category" value={category} />
      </div>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-full bg-green text-[#04180d] font-semibold text-sm px-5 py-2.5 disabled:opacity-60"
      >
        {pending ? "Salvando..." : "Adicionar lançamento"}
      </button>
    </form>
  );
}
