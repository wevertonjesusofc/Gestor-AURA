"use client";

import { useEffect, useRef, useState } from "react";
import {
  parseCommand,
  describeParsedCommand,
  WRITE_INTENTS,
  type ParsedCommand,
} from "@/lib/aura-nlu";
import { sendMessage } from "@/app/(app)/aura/actions";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [pending, setPending] = useState<ParsedCommand | null>(null);
  const [reply, setReply] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function openPalette() {
    setText("");
    setPending(null);
    setReply(null);
    setOpen(true);
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) {
          setOpen(false);
        } else {
          openPalette();
        }
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  async function runQuery(queryText: string) {
    setLoading(true);
    const res = await sendMessage(queryText);
    setReply(res.reply);
    setLoading(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || loading) return;
    const command = parseCommand(text);
    if (WRITE_INTENTS.has(command.intent)) {
      setPending(command);
      setReply(null);
    } else {
      setPending(null);
      runQuery(text);
    }
  }

  async function confirm() {
    setLoading(true);
    const res = await sendMessage(text);
    setReply(res.reply);
    setPending(null);
    setLoading(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={openPalette}
        className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-line bg-surface text-left text-sm text-foreground-faint hover:border-green/30 transition-colors mb-6"
      >
        <span className="text-green text-[13px]">✎</span>
        <span className="flex-1">Pergunte ou registre algo na Aura...</span>
        <kbd className="hidden sm:inline text-[10px] font-medium text-foreground-faint border border-line rounded px-1.5 py-0.5">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="relative w-full max-w-lg rounded-2xl border border-green/30 bg-surface shadow-2xl shadow-black/50 overflow-hidden">
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-3 px-4 py-3 border-b border-line"
            >
              <span className="text-green">✎</span>
              <input
                ref={inputRef}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setPending(null);
                  setReply(null);
                }}
                placeholder="Pergunte ou registre algo na Aura..."
                className="flex-1 bg-transparent outline-none text-sm placeholder:text-foreground-faint"
              />
              <kbd className="text-[10px] text-foreground-faint border border-line rounded px-1.5 py-0.5">
                Esc
              </kbd>
            </form>

            <div className="p-4 min-h-[64px]">
              {loading && <p className="text-sm text-foreground-faint">Consultando...</p>}

              {!loading && pending && (
                <div className="flex flex-col gap-3">
                  <p className="text-sm">
                    Entendi: <span className="font-medium">{describeParsedCommand(pending)}</span>.
                    Confirmar?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={confirm}
                      className="text-xs font-semibold px-3 py-1.5 rounded-full bg-green text-[#04180d]"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPending(null);
                        inputRef.current?.focus();
                      }}
                      className="text-xs font-medium px-3 py-1.5 rounded-full border border-line text-foreground-dim"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="text-xs font-medium px-3 py-1.5 rounded-full text-foreground-faint hover:text-foreground"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {!loading && !pending && reply && (
                <p className="text-sm text-foreground-dim leading-relaxed">{reply}</p>
              )}

              {!loading && !pending && !reply && (
                <p className="text-xs text-foreground-faint leading-relaxed">
                  Experimente: &quot;gastei R$50 com gasolina&quot;, &quot;quanto tenho
                  para receber?&quot;, &quot;agenda uma gravação amanhã às 14h&quot;.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
