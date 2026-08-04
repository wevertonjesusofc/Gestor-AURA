"use client";

import { useTransition } from "react";
import { updateDocumentStatus } from "./actions";

const STATUS_LABELS: Record<string, string> = {
  pendente: "Pendente",
  enviado: "Enviado",
  assinado: "Assinado",
};

const STATUS_STYLES: Record<string, string> = {
  pendente: "bg-white/5 text-foreground-faint",
  enviado: "bg-yellow-500/10 text-yellow-400",
  assinado: "bg-green-dim text-green",
};

export function DocumentStatusSelect({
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
          updateDocumentStatus(id, e.target.value);
        })
      }
      className={`text-xs font-medium px-2.5 py-1 rounded-full border-0 outline-none cursor-pointer ${STATUS_STYLES[status] ?? STATUS_STYLES.pendente}`}
    >
      {Object.entries(STATUS_LABELS).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
