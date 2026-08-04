"use client";

import { useActionState, useState } from "react";
import { updateProject, type FormState } from "../actions";

const initialState: FormState = {};

export function EditProjectForm({
  projectId,
  title,
  value,
  clientId,
  clientName,
  clients,
}: {
  projectId: string;
  title: string;
  value: number | null;
  clientId: string | null;
  clientName: string | null;
  clients: { id: string; name: string }[];
}) {
  const [editing, setEditing] = useState(false);
  const updateWithId = updateProject.bind(null, projectId);
  const [state, formAction, pending] = useActionState(updateWithId, initialState);

  if (!editing) {
    return (
      <div>
        <h1 className="text-2xl font-bold tracking-tight mt-1">{title}</h1>
        <div className="flex items-center gap-2 mt-1">
          <p className="text-sm text-foreground-dim">
            {clientName ?? "Sem cliente vinculado"}
          </p>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-xs font-medium text-foreground-faint hover:text-green"
          >
            Editar
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      action={(fd) => {
        formAction(fd);
        setEditing(false);
      }}
      className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 max-w-lg"
    >
      <div className="grid sm:grid-cols-2 gap-3">
        <input
          name="title"
          type="text"
          defaultValue={title}
          required
          placeholder="Título do projeto"
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
        <input
          name="value"
          type="number"
          step="0.01"
          min="0"
          defaultValue={value ?? ""}
          placeholder="Valor (R$, opcional)"
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
      </div>
      <select
        name="clientId"
        defaultValue={clientId ?? ""}
        className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm outline-none focus:border-green/50"
      >
        <option value="">Sem cliente vinculado</option>
        {clients.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="self-start rounded-full bg-green text-[#04180d] font-semibold text-sm px-5 py-2.5 disabled:opacity-60"
        >
          {pending ? "Salvando..." : "Salvar"}
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="text-sm text-foreground-faint hover:text-foreground"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
