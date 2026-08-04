"use client";

import { useTransition } from "react";
import { updateClientStatus } from "./actions";

const STATUS_STYLES: Record<string, string> = {
  ativo: "bg-green-dim text-green",
  atrasado: "bg-red-500/10 text-red-400",
  inativo: "bg-white/5 text-foreground-faint",
};

export function ClientStatusSelect({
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
          updateClientStatus(id, e.target.value);
        })
      }
      className={`text-xs font-medium px-2.5 py-1 rounded-full border-0 outline-none cursor-pointer ${STATUS_STYLES[status] ?? STATUS_STYLES.inativo}`}
    >
      <option value="ativo">ativo</option>
      <option value="atrasado">atrasado</option>
      <option value="inativo">inativo</option>
    </select>
  );
}
