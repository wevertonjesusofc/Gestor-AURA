"use client";

import { useActionState } from "react";
import { connectWhatsapp, type FormState } from "./actions";

const initialState: FormState = {};

// Caminho avançado: conectar colando um Phone Number ID + Access Token já
// gerados manualmente no Meta for Developers, sem passar pelo Embedded
// Signup. Útil pra testar antes do App estar com o Embedded Signup pronto.
export function ManualConnectForm() {
  const [state, formAction, pending] = useActionState(connectWhatsapp, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input
        name="whatsappPhoneId"
        type="text"
        placeholder="Phone Number ID"
        className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
      />
      <input
        name="whatsappAccessToken"
        type="password"
        placeholder="Access Token"
        className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
      />
      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-full border border-line text-foreground-dim font-semibold text-sm px-5 py-2.5 disabled:opacity-60"
      >
        {pending ? "Conectando..." : "Conectar manualmente"}
      </button>
    </form>
  );
}
