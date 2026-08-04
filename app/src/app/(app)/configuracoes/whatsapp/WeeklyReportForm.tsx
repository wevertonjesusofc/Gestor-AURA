"use client";

import { useActionState, useState } from "react";
import { saveWeeklyReportSettings, type FormState } from "./actions";

const DAYS = [
  { value: "monday", label: "Segunda-feira" },
  { value: "tuesday", label: "Terça-feira" },
  { value: "wednesday", label: "Quarta-feira" },
  { value: "thursday", label: "Quinta-feira" },
  { value: "friday", label: "Sexta-feira" },
  { value: "saturday", label: "Sábado" },
  { value: "sunday", label: "Domingo" },
];

const initialState: FormState = {};

export function WeeklyReportForm({
  enabled,
  day,
  hour,
  format,
  recipient,
}: {
  enabled: boolean;
  day: string | null;
  hour: string | null;
  format: string;
  recipient: string | null;
}) {
  const [state, formAction, pending] = useActionState(saveWeeklyReportSettings, initialState);
  const [isEnabled, setIsEnabled] = useState(enabled);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={isEnabled}
          onChange={(e) => setIsEnabled(e.target.checked)}
          className="accent-[var(--green)]"
        />
        Ativar relatório semanal automático
      </label>
      <input type="hidden" name="weeklyReportEnabled" value={String(isEnabled)} />

      <div className="grid sm:grid-cols-2 gap-3">
        <select
          name="weeklyReportDay"
          defaultValue={day ?? "monday"}
          disabled={!isEnabled}
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm outline-none focus:border-green/50 disabled:opacity-50"
        >
          {DAYS.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
        <input
          name="weeklyReportHour"
          type="time"
          defaultValue={hour ?? "08:00"}
          disabled={!isEnabled}
          className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm outline-none focus:border-green/50 disabled:opacity-50"
        />
      </div>

      <input
        name="weeklyReportRecipient"
        type="text"
        defaultValue={recipient ?? ""}
        placeholder="Número que recebe (ex: 5511999999999)"
        disabled={!isEnabled}
        className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm placeholder:text-foreground-faint outline-none focus:border-green/50 disabled:opacity-50"
      />

      <select
        name="weeklyReportFormat"
        defaultValue={format}
        disabled={!isEnabled}
        className="rounded-lg bg-background border border-line px-3.5 py-2.5 text-sm outline-none focus:border-green/50 disabled:opacity-50"
      >
        <option value="texto">Só texto</option>
        <option value="texto_audio">Texto + áudio (precisa de TTS configurado)</option>
      </select>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
      {state.success && <p className="text-sm text-green">Configuração salva.</p>}

      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-full bg-green text-[#04180d] font-semibold text-sm px-5 py-2.5 disabled:opacity-60"
      >
        {pending ? "Salvando..." : "Salvar"}
      </button>
    </form>
  );
}
