"use client";

import { useTransition } from "react";
import { updateLeadStage } from "./actions";

const STAGE_LABELS: Record<string, string> = {
  novo: "Novo",
  contato: "Em contato",
  proposta: "Negociando",
  fechado: "Fechado",
  perdido: "Perdido",
};

const STAGE_STYLES: Record<string, string> = {
  novo: "bg-white/5 text-foreground-faint",
  contato: "bg-blue-500/10 text-blue-400",
  proposta: "bg-yellow-500/10 text-yellow-400",
  fechado: "bg-green-dim text-green",
  perdido: "bg-red-500/10 text-red-400",
};

export function LeadStageSelect({ id, stage }: { id: string; stage: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <select
      value={stage}
      disabled={pending}
      onChange={(e) =>
        startTransition(() => {
          updateLeadStage(id, e.target.value);
        })
      }
      className={`text-xs font-medium px-2.5 py-1 rounded-full border-0 outline-none cursor-pointer ${STAGE_STYLES[stage] ?? STAGE_STYLES.novo}`}
    >
      {Object.entries(STAGE_LABELS).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
