import Link from "next/link";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { StatCard, formatBRL } from "@/components/StatCard";
import { FinanceEntryForm } from "./FinanceEntryForm";
import { deleteFinanceEntry } from "./actions";

export default async function FinanceiroPage() {
  const session = await requireSession();
  const companyId = session.user.companyId;

  const [entries, clients, projects] = await Promise.all([
    db.financeEntry.findMany({
      where: { companyId },
      orderBy: { date: "desc" },
    }),
    db.client.findMany({
      where: { companyId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    db.project.findMany({
      where: { companyId },
      orderBy: { title: "asc" },
      select: { id: true, title: true },
    }),
  ]);

  // lançamentos "pendentes" (a pagar/a receber) só contam quando forem realizados
  const receita = entries
    .filter((e) => e.type === "receita" && e.paid)
    .reduce((acc, e) => acc + e.amount, 0);
  const receitaPrevista = entries
    .filter((e) => e.type === "receita" && !e.paid)
    .reduce((acc, e) => acc + e.amount, 0);
  const despesa = entries
    .filter((e) => e.type === "despesa" && e.paid)
    .reduce((acc, e) => acc + e.amount, 0);
  const despesaPendente = entries
    .filter((e) => e.type === "despesa" && !e.paid)
    .reduce((acc, e) => acc + e.amount, 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Financeiro</h1>
          <p className="text-sm text-foreground-dim mt-1">
            Todas as entradas e saídas da sua empresa.
          </p>
        </div>
        <Link
          href="/financeiro/inteligente"
          className="text-xs font-semibold text-green border border-green/30 rounded-full px-4 py-2 hover:bg-green-dim transition-colors"
        >
          Ver financeiro inteligente →
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Receita recebida" value={formatBRL(receita)} accent />
        <StatCard
          label="Receita prevista"
          value={formatBRL(receitaPrevista)}
          hint="Veja em Contas"
        />
        <StatCard label="Despesa paga" value={formatBRL(despesa)} />
        <StatCard
          label="Despesa a pagar"
          value={formatBRL(despesaPendente)}
          hint="Veja em Contas"
        />
        <StatCard label="Saldo" value={formatBRL(receita - despesa)} />
      </div>

      <FinanceEntryForm clients={clients} projects={projects} />

      <div className="rounded-xl border border-line bg-surface overflow-hidden">
        {entries.length === 0 ? (
          <p className="text-sm text-foreground-faint p-5">
            Nenhum lançamento ainda.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-foreground-faint text-xs uppercase tracking-wide border-b border-line">
                <th className="px-5 py-3 font-medium">Descrição</th>
                <th className="px-5 py-3 font-medium">Data</th>
                <th className="px-5 py-3 font-medium">Valor</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3 font-medium">
                    {entry.description}
                    {!entry.paid && (
                      <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-400">
                        {entry.type === "receita" ? "Previsto" : "Pendente"}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-foreground-faint">
                    {entry.date.toLocaleDateString("pt-BR")}
                  </td>
                  <td
                    className={`px-5 py-3 font-semibold ${
                      entry.type === "receita" ? "text-green" : "text-red-400"
                    }`}
                  >
                    {entry.type === "receita" ? "+" : "-"}
                    {formatBRL(entry.amount)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <form action={deleteFinanceEntry.bind(null, entry.id)}>
                      <button
                        type="submit"
                        className="text-xs text-foreground-faint hover:text-red-400"
                      >
                        Remover
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
