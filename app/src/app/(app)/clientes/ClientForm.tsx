"use client";

import { useActionState, useRef } from "react";
import { createClient, type FormState } from "./actions";

const initialState: FormState = {};

export function ClientForm() {
  const [state, formAction, pending] = useActionState(createClient, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={(fd) => {
        formAction(fd);
        formRef.current?.reset();
      }}
      className="rounded-xl border border-line bg-surface p-5 flex flex-col gap-4"
    >
      <div className="grid sm:grid-cols-3 gap-3">
        <input
          name="name"
          type="text"
          placeholder="Nome do cliente"
          required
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
      </div>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-full bg-green text-[#04180d] font-semibold text-sm px-5 py-2.5 disabled:opacity-60"
      >
        {pending ? "Salvando..." : "Adicionar cliente"}
      </button>
    </form>
  );
}
