"use client";

import { useActionState } from "react";
import { login, type FormState } from "@/app/actions/auth";

const initialState: FormState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-foreground-dim">Email</span>
        <input
          name="email"
          type="email"
          placeholder="voce@email.com"
          required
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground-faint outline-none focus:border-green/50 transition-colors"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-foreground-dim">Senha</span>
        <input
          name="password"
          type="password"
          placeholder="Sua senha"
          required
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground-faint outline-none focus:border-green/50 transition-colors"
        />
      </label>

      {state.error && <p className="text-sm text-red-400 -mt-1">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 w-full rounded-full bg-green text-[#04180d] font-semibold text-sm py-3 disabled:opacity-60 transition-transform active:scale-[0.98]"
      >
        {pending ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
