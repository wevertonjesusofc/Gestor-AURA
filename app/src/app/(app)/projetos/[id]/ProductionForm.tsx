"use client";

import { useActionState } from "react";
import {
  updateProjectProduction,
  type ProductionFormState,
} from "../actions";
import { toLocalDateInputValue } from "@/lib/dates";

const initialState: ProductionFormState = {};

function toInputDate(date: Date | null) {
  if (!date) return "";
  return toLocalDateInputValue(new Date(date));
}

export function ProductionForm({
  projectId,
  startDate,
  endDate,
  team,
  equipment,
}: {
  projectId: string;
  startDate: Date | null;
  endDate: Date | null;
  team: string | null;
  equipment: string | null;
}) {
  const updateWithId = updateProjectProduction.bind(null, projectId);
  const [state, formAction, pending] = useActionState(updateWithId, initialState);

  return (
    <form action={formAction} className="rounded-xl border border-line bg-surface p-5 flex flex-col gap-4">
      <h2 className="font-semibold text-sm">Produção</h2>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-foreground-faint">Início</span>
          <input
            name="startDate"
            type="date"
            defaultValue={toInputDate(startDate)}
            className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm outline-none focus:border-green/50"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-foreground-faint">Entrega</span>
          <input
            name="endDate"
            type="date"
            defaultValue={toInputDate(endDate)}
            className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm outline-none focus:border-green/50"
          />
        </label>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-foreground-faint">Equipe / freelancers</span>
        <input
          name="team"
          type="text"
          defaultValue={team ?? ""}
          placeholder="Ex: João (câmera), Marina (edição)"
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-foreground-faint">Equipamentos</span>
        <input
          name="equipment"
          type="text"
          defaultValue={equipment ?? ""}
          placeholder="Ex: Drone, gimbal, 2 câmeras"
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
      </label>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-full bg-green text-[#04180d] font-semibold text-sm px-5 py-2.5 disabled:opacity-60"
      >
        {pending ? "Salvando..." : "Salvar produção"}
      </button>
    </form>
  );
}
