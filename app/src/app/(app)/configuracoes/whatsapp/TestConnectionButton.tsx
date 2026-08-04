"use client";

import { useState, useTransition } from "react";
import { testWhatsappConnection } from "./actions";

export function TestConnectionButton() {
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-2 items-start">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setResult(await testWhatsappConnection());
          })
        }
        className="text-xs font-medium px-3.5 py-2 rounded-full border border-line text-foreground-dim hover:text-foreground disabled:opacity-60"
      >
        {pending ? "Testando..." : "Testar conexão"}
      </button>
      {result && (
        <p className={`text-xs ${result.ok ? "text-green" : "text-red-400"}`}>{result.message}</p>
      )}
    </div>
  );
}
