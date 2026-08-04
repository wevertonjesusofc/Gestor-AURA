export function StatCard({
  label,
  value,
  hint,
  accent,
  trendPercent,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
  trendPercent?: number | null;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-medium text-foreground-faint uppercase tracking-wide">
          {label}
        </p>
        {trendPercent !== undefined &&
          (trendPercent == null ? (
            <span className="text-xs font-medium text-foreground-faint">
              — sem mês anterior
            </span>
          ) : (
            <TrendBadge percent={trendPercent} />
          ))}
      </div>
      <p className={`text-2xl font-bold tracking-tight ${accent ? "text-green" : ""}`}>
        {value}
      </p>
      {hint && <p className="text-xs text-foreground-faint mt-1">{hint}</p>}
    </div>
  );
}

export function TrendBadge({ percent }: { percent: number }) {
  const up = percent >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-semibold px-1.5 py-0.5 rounded-full ${
        up ? "bg-green-dim text-green" : "bg-red-500/10 text-red-400"
      }`}
    >
      {up ? "▲" : "▼"} {Math.abs(percent).toFixed(0)}%
    </span>
  );
}

export function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
