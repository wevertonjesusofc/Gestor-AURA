"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { updateLeadStage } from "./actions";
import { formatBRL } from "@/components/StatCard";

type Lead = {
  id: string;
  name: string;
  value: number | null;
  email: string | null;
  phone: string | null;
  stage: string;
};

const COLUMNS = [
  { key: "novo", label: "Novo" },
  { key: "contato", label: "Em contato" },
  { key: "proposta", label: "Negociando" },
  { key: "fechado", label: "Fechado" },
  { key: "perdido", label: "Perdido" },
];

export function KanbanBoard({ initialLeads }: { initialLeads: Lead[] }) {
  // Server data is the source of truth; pendingMoves only overrides the
  // stage locally until the server action's revalidation catches up, so we
  // never need to sync copied state from props via an effect.
  const [pendingMoves, setPendingMoves] = useState<Record<string, string>>({});
  const [, startTransition] = useTransition();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<string | null>(null);

  const leads = initialLeads.map((l) =>
    pendingMoves[l.id] ? { ...l, stage: pendingMoves[l.id] } : l
  );

  function handleDrop(stage: string) {
    setOverColumn(null);
    if (!dragId) return;
    const id = dragId;
    setPendingMoves((prev) => ({ ...prev, [id]: stage }));
    startTransition(() => {
      updateLeadStage(id, stage);
    });
    setDragId(null);
  }

  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {COLUMNS.map((col) => {
        const items = leads.filter((l) => l.stage === col.key);
        const isOver = overColumn === col.key;
        return (
          <div
            key={col.key}
            onDragOver={(e) => {
              e.preventDefault();
              setOverColumn(col.key);
            }}
            onDragLeave={() => setOverColumn((c) => (c === col.key ? null : c))}
            onDrop={(e) => {
              e.preventDefault();
              handleDrop(col.key);
            }}
            className={`w-64 shrink-0 rounded-xl border p-3 min-h-[240px] flex flex-col gap-2 transition-colors ${
              isOver ? "border-green/50 bg-green-dim" : "border-line bg-surface"
            }`}
          >
            <div className="flex items-center justify-between px-1 mb-1">
              <span className="text-xs font-semibold text-foreground-dim uppercase tracking-wide">
                {col.label}
              </span>
              <span className="text-xs text-foreground-faint">{items.length}</span>
            </div>
            {items.map((lead) => (
              <Link
                key={lead.id}
                href={`/comercial/${lead.id}`}
                draggable
                onDragStart={(e) => {
                  setDragId(lead.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                className="block rounded-lg border border-line bg-background px-3 py-2.5 text-sm cursor-grab active:cursor-grabbing hover:border-green/40 transition-colors"
              >
                <p className="font-medium truncate">{lead.name}</p>
                {lead.value != null && (
                  <p className="text-xs text-green mt-0.5">{formatBRL(lead.value)}</p>
                )}
              </Link>
            ))}
          </div>
        );
      })}
    </div>
  );
}
