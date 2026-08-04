"use client";

import { useActionState, useRef } from "react";
import { createAgendaEvent, type FormState } from "./actions";
import { toLocalDateInputValue } from "@/lib/dates";

const initialState: FormState = {};

function todayISO() {
  return toLocalDateInputValue(new Date());
}

export function AgendaEventForm() {
  const [state, formAction, pending] = useActionState(
    createAgendaEvent,
    initialState
  );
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
      <div className="grid sm:grid-cols-4 gap-3">
        <input
          name="title"
          type="text"
          placeholder="Título do evento"
          required
          className="sm:col-span-2 rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
        <input
          name="date"
          type="date"
          defaultValue={todayISO()}
          required
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm outline-none focus:border-green/50"
        />
        <input
          name="time"
          type="time"
          defaultValue="09:00"
          required
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm outline-none focus:border-green/50"
        />
      </div>
      <input
        name="notes"
        type="text"
        placeholder="Notas (opcional)"
        className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
      />

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-full bg-green text-[#04180d] font-semibold text-sm px-5 py-2.5 disabled:opacity-60"
      >
        {pending ? "Salvando..." : "Agendar"}
      </button>
    </form>
  );
}
