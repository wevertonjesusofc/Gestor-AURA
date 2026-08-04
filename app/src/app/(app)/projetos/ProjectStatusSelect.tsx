"use client";

import { useTransition } from "react";
import { updateProjectStatus } from "./actions";

const STATUS_LABELS: Record<string, string> = {
  orcamento: "Orçamento",
  contratado: "Contratado",
  em_producao: "Em produção",
  entregue: "Entregue",
};

const STATUS_STYLES: Record<string, string> = {
  orcamento: "bg-white/5 text-foreground-faint",
  contratado: "bg-blue-500/10 text-blue-400",
  em_producao: "bg-yellow-500/10 text-yellow-400",
  entregue: "bg-green-dim text-green",
};

export function ProjectStatusSelect({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <select
      value={status}
      disabled={pending}
      onChange={(e) =>
        startTransition(() => {
          updateProjectStatus(id, e.target.value);
        })
      }
      className={`text-xs font-medium px-2.5 py-1 rounded-full border-0 outline-none cursor-pointer ${STATUS_STYLES[status] ?? STATUS_STYLES.orcamento}`}
    >
      {Object.entries(STATUS_LABELS).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
