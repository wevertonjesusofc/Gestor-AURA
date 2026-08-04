"use client";

import { useActionState, useRef, useState } from "react";
import { registerPayment, type PaymentFormState } from "../actions";
import { toLocalDateInputValue } from "@/lib/dates";

const initialState: PaymentFormState = {};

function todayISO() {
  return toLocalDateInputValue(new Date());
}

export function PaymentForm({ projectId }: { projectId: string }) {
  const registerWithId = registerPayment.bind(null, projectId);
  const [state, formAction, pending] = useActionState(registerWithId, initialState);
  const [received, setReceived] = useState(true);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={(fd) => {
        formAction(fd);
        formRef.current?.reset();
        setReceived(true);
      }}
      className="flex flex-col gap-2"
    >
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setReceived(true)}
          className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
            received
              ? "border-green bg-green-dim text-green"
              : "border-line text-foreground-dim"
          }`}
        >
          Recebido
        </button>
        <button
          type="button"
          onClick={() => setReceived(false)}
          className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
            !received
              ? "border-yellow-400/50 bg-yellow-500/10 text-yellow-400"
              : "border-line text-foreground-dim"
          }`}
        >
          Previsto pra depois
        </button>
        <input type="hidden" name="received" value={String(received)} />
      </div>

      <div className="flex gap-2 items-start">
        <input
          name="amount"
          type="number"
          step="0.01"
          min="0"
          placeholder={received ? "Valor recebido (R$)" : "Valor previsto (R$)"}
          required
          className="flex-1 rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
        <input
          name="date"
          type="date"
          defaultValue={todayISO()}
          required
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm outline-none focus:border-green/50"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-green text-[#04180d] font-semibold text-sm px-4 py-2.5 disabled:opacity-60 whitespace-nowrap"
        >
          {pending ? "Salvando..." : "Registrar"}
        </button>
      </div>
      <p className="text-xs text-foreground-faint">
        Ex: recebeu parte hoje? Registre como &quot;Recebido&quot;. O restante que só
        vai cair numa data futura, registre como &quot;Previsto pra depois&quot; com a
        data combinada.
      </p>
      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
    </form>
  );
}
