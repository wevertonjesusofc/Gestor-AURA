"use client";

import { useRef, useState, useTransition } from "react";
import {
  addChecklistItem,
  toggleChecklistItem,
  deleteChecklistItem,
} from "../actions";

type Item = { id: string; title: string; done: boolean };

export function Checklist({
  projectId,
  items,
}: {
  projectId: string;
  items: Item[];
}) {
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <h2 className="font-semibold text-sm mb-4">Checklist</h2>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const value = title.trim();
          if (!value) return;
          setTitle("");
          startTransition(() => {
            addChecklistItem(projectId, value);
          });
        }}
        className="flex gap-2 mb-4"
      >
        <input
          ref={inputRef}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          type="text"
          placeholder="Novo item..."
          className="flex-1 rounded-lg bg-background border border-line px-3.5 py-2 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-green text-[#04180d] font-semibold text-sm px-4 disabled:opacity-60"
        >
          +
        </button>
      </form>

      {items.length === 0 ? (
        <p className="text-sm text-foreground-faint">Nenhum item ainda.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={item.done}
                onChange={(e) =>
                  startTransition(() => {
                    toggleChecklistItem(item.id, projectId, e.target.checked);
                  })
                }
                className="accent-green"
              />
              <span className={item.done ? "line-through text-foreground-faint" : ""}>
                {item.title}
              </span>
              <button
                onClick={() =>
                  startTransition(() => {
                    deleteChecklistItem(item.id, projectId);
                  })
                }
                className="ml-auto text-xs text-foreground-faint hover:text-red-400"
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
