"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Orb } from "@/components/Orb";
import { sendMessage } from "./actions";
import { saveDocumentFromChat } from "../documentos/actions";

type Message = { role: "user" | "aura"; text: string };

const SUGGESTIONS = [
  "Gastei R$180 com gasolina",
  "Recebi R$3000 do cliente João",
  "Agenda uma gravação amanhã às 14h",
  "Quanto lucrei este mês?",
  "Novo cliente Marina Souza",
];

export function AuraChat() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "aura",
      text: "Oi, sou a Aura. Me conta o que aconteceu — um gasto, um recebimento, um agendamento — ou anexa um PDF ou print de uma nota fiscal que eu já guardo em Documentos.",
    },
  ]);
  const [input, setInput] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [pending, startTransition] = useTransition();
  const listRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function scrollToBottom() {
    requestAnimationFrame(() => {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    });
  }

  function submit(text: string) {
    const trimmed = text.trim();
    if (pending) return;
    if (!trimmed && !file) return;

    const attachedFile = file;
    setMessages((prev) => [
      ...prev,
      { role: "user", text: trimmed || `📎 ${attachedFile?.name}` },
    ]);
    setInput("");
    setFile(null);
    scrollToBottom();

    if (attachedFile) {
      startTransition(async () => {
        const fd = new FormData();
        fd.set("file", attachedFile);
        fd.set("caption", trimmed);
        const { reply, saved } = await saveDocumentFromChat(fd);
        setMessages((prev) => [...prev, { role: "aura", text: reply }]);
        scrollToBottom();
        if (saved) {
          setTimeout(() => router.push("/documentos"), 900);
        }
      });
      return;
    }

    startTransition(async () => {
      const { reply } = await sendMessage(trimmed);
      setMessages((prev) => [...prev, { role: "aura", text: reply }]);
      scrollToBottom();
    });
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-h-[820px]">
      <div className="flex items-center gap-4 pb-4 border-b border-line mb-4">
        <Orb width={72} height={56} active={pending} />
        <div>
          <h1 className="text-lg font-bold tracking-tight">Falar com Aura</h1>
          <p className="text-xs text-foreground-faint">
            {pending ? "Processando..." : "Pronta para ouvir"}
          </p>
        </div>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
              m.role === "user"
                ? "self-end bg-green-dim text-foreground border border-green/20"
                : "self-start bg-surface border border-line text-foreground-dim"
            }`}
          >
            {m.text}
          </div>
        ))}
        {pending && (
          <div className="self-start bg-surface border border-line text-foreground-faint rounded-2xl px-4 py-2.5 text-sm">
            Entendendo...
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mt-4 mb-3">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => submit(s)}
            className="text-xs text-foreground-faint border border-line rounded-full px-3 py-1.5 hover:text-foreground hover:border-white/20 transition-colors"
          >
            {s}
          </button>
        ))}
      </div>

      {file && (
        <div className="flex items-center gap-2 mb-2 text-xs text-foreground-dim bg-surface border border-line rounded-full px-3 py-1.5 self-start">
          <span>📎 {file.name}</span>
          <button
            type="button"
            onClick={() => setFile(null)}
            className="text-foreground-faint hover:text-red-400"
            aria-label="Remover anexo"
          >
            ×
          </button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(input);
        }}
        className="flex gap-2"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={pending}
          aria-label="Anexar arquivo"
          className="rounded-full border border-line px-3.5 text-foreground-dim hover:text-green hover:border-green/40 transition-colors disabled:opacity-60"
        >
          📎
        </button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            file ? "Descreva o documento (opcional)..." : "Fale com a Aura..."
          }
          className="flex-1 rounded-full bg-surface border border-line px-4 py-3 text-sm outline-none focus:border-green/50"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-green text-[#04180d] font-semibold text-sm px-6 disabled:opacity-60"
        >
          Enviar
        </button>
      </form>
    </div>
  );
}
