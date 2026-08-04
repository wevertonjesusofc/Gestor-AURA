"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { AuraAction } from "@/lib/aura-actions";
import { parseLocalDate } from "@/lib/dates";
import { snoozeAction, resolveAction } from "./actions";

export function ActionCard({ action }: { action: AuraAction }) {
  const [isPending, startTransition] = useTransition();
  const [showSnooze, setShowSnooze] = useState(false);
  const [customDate, setCustomDate] = useState("");
  const [resolved, setResolved] = useState(false);

  const priorityStyle =
    action.priority === "urgente"
      ? "border-red-500/25 bg-red-500/5"
      : "border-yellow-500/25 bg-yellow-500/5";
  const badgeStyle =
    action.priority === "urgente"
      ? "bg-red-500/10 text-red-400"
      : "bg-yellow-500/10 text-yellow-400";

  function snooze(days: number) {
    const until = new Date();
    until.setDate(until.getDate() + days);
    until.setHours(9, 0, 0, 0);
    startTransition(() => snoozeAction(action.actionKey, until));
    setShowSnooze(false);
  }

  function snoozeCustom() {
    if (!customDate) return;
    startTransition(() => snoozeAction(action.actionKey, parseLocalDate(customDate)));
    setShowSnooze(false);
  }

  function resolve() {
    setResolved(true);
    startTransition(() => resolveAction(action.actionKey));
  }

  if (resolved) {
    return (
      <div className="rounded-xl border border-line bg-surface p-4 flex items-center justify-between text-sm text-foreground-faint">
        <span>Ação resolvida.</span>
        <button
          type="button"
          onClick={() => setResolved(false)}
          className="text-xs font-medium text-green hover:underline"
        >
          Desfazer
        </button>
      </div>
    );
  }

  return (
    <div className={`rounded-xl border p-4 flex flex-col gap-3 ${priorityStyle}`}>
      <div>
        <span
          className={`inline-block text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full mb-2 ${badgeStyle}`}
        >
          {action.priority === "urgente" ? "Urgente" : "Atenção"}
        </span>
        <p className="text-sm font-semibold leading-snug">{action.title}</p>
        <p className="text-xs text-foreground-faint mt-1 leading-relaxed">
          {action.description}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={action.href}
          className="text-xs font-medium px-3 py-1.5 rounded-full bg-green text-[#04180d]"
        >
          Abrir
        </Link>
        <button
          type="button"
          disabled={isPending}
          onClick={resolve}
          className="text-xs font-medium px-3 py-1.5 rounded-full border border-line text-foreground-dim hover:text-green disabled:opacity-60"
        >
          Resolver
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowSnooze((s) => !s)}
            className="text-xs font-medium px-3 py-1.5 rounded-full border border-line text-foreground-dim hover:text-foreground"
          >
            Adiar
          </button>
          {showSnooze && (
            <div className="absolute z-10 mt-2 w-56 rounded-lg border border-line bg-surface p-2 flex flex-col gap-1 shadow-lg">
              <button
                type="button"
                onClick={() => snooze(1)}
                className="text-left text-xs px-2 py-1.5 rounded hover:bg-white/5"
              >
                Amanhã
              </button>
              <button
                type="button"
                onClick={() => snooze(3)}
                className="text-left text-xs px-2 py-1.5 rounded hover:bg-white/5"
              >
                Em 3 dias
              </button>
              <button
                type="button"
                onClick={() => snooze(7)}
                className="text-left text-xs px-2 py-1.5 rounded hover:bg-white/5"
              >
                Próxima semana
              </button>
              <div className="flex items-center gap-1 pt-1.5 mt-1 border-t border-line">
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="flex-1 text-xs bg-background border border-line rounded px-1.5 py-1 outline-none focus:border-green/50"
                />
                <button
                  type="button"
                  onClick={snoozeCustom}
                  className="text-xs font-medium px-2.5 py-1 rounded bg-green text-[#04180d]"
                >
                  OK
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
