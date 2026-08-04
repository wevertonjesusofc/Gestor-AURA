import Link from "next/link";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { StatCard, formatBRL } from "@/components/StatCard";
import { markExpensePaid } from "../financeiro/actions";

const PAYMENT_STATUS: Record<string, { label: string; style: string }> = {
  pendente: { label: "Pendente", style: "bg-white/5 text-foreground-faint" },
  parcial: { label: "Parcial", style: "bg-yellow-500/10 text-yellow-400" },
  pago: { label: "Pago", style: "bg-green-dim text-green" },
};

const PAYEE_GROUPS = [
  { key: "freelancer", label: "Freelancers" },
  { key: "equipamento", label: "Equipamento (locação/compra)" },
  { key: "outro", label: "Outras despesas" },
] as const;

export default async function ContasPage() {
  const session = await requireSession();
  const companyId = session.user.companyId;

  const [projects, pendingExpenses] = await Promise.all([
    db.project.findMany({
      where: { companyId, value: { not: null } },
      include: {
        client: { select: { name: true } },
        financeEntries: { where: { type: "receita", paid: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.financeEntry.findMany({
      where: { companyId, type: "despesa", paid: false },
      include: {
        client: { select: { name: true } },
        project: { select: { title: true } },
      },
      orderBy: { date: "asc" },
    }),
  ]);

  const receivables = projects
    .map((p) => {
      const recebido = p.financeEntries.reduce((acc, e) => acc + e.amount, 0);
      const contratado = p.value ?? 0;
      const saldo = contratado - recebido;
      const status =
        recebido <= 0 ? "pendente" : recebido >= contratado ? "pago" : "parcial";
      return {
        id: p.id,
        title: p.title,
        clientName: p.client?.name ?? "Sem cliente",
        contratado,
        recebido,
        saldo: Math.max(saldo, 0),
        status,
      };
    })
    .sort((a, b) => b.saldo - a.saldo);

  const totalAReceber = receivables.reduce((acc, r) => acc + r.saldo, 0);
  const totalAPagar = pendingExpenses.reduce((acc, e) => acc + e.amount, 0);

  const expensesByGroup = PAYEE_GROUPS.map((group) => ({
    ...group,
    items: pendingExpenses.filter((e) => e.payeeType === group.key),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Contas</h1>
        <p className="text-sm text-foreground-dim mt-1">
          Tudo que você tem a receber e a pagar, num só lugar.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <StatCard label="Total a receber" value={formatBRL(totalAReceber)} accent />
        <StatCard label="Total a pagar" value={formatBRL(totalAPagar)} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <div className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-foreground-dim uppercase tracking-wide">
            A receber
          </h2>
          <div className="rounded-xl border border-line bg-surface overflow-hidden">
            {receivables.length === 0 ? (
              <p className="text-sm text-foreground-faint p-5">
                Nenhum contrato com valor cadastrado ainda.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-foreground-faint text-xs uppercase tracking-wide border-b border-line">
                    <th className="px-4 py-3 font-medium">Projeto</th>
                    <th className="px-4 py-3 font-medium">Pago</th>
                    <th className="px-4 py-3 font-medium">A receber</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {receivables.map((r) => (
                    <tr key={r.id} className="border-b border-line last:border-0">
                      <td className="px-4 py-3 font-medium">
                        <Link href={`/projetos/${r.id}`} className="hover:text-green">
                          {r.title}
                        </Link>
                        <div className="text-xs text-foreground-faint font-normal">
                          {r.clientName}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-green font-semibold">
                        {formatBRL(r.recebido)}
                      </td>
                      <td className="px-4 py-3 font-semibold">{formatBRL(r.saldo)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-medium px-2.5 py-1 rounded-full ${PAYMENT_STATUS[r.status].style}`}
                        >
                          {PAYMENT_STATUS[r.status].label}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <h2 className="text-sm font-semibold text-foreground-dim uppercase tracking-wide">
            A pagar
          </h2>

          {expensesByGroup.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface overflow-hidden">
              <p className="text-sm text-foreground-faint p-5">
                Nenhuma despesa pendente. Tudo pago!
              </p>
            </div>
          ) : (
            expensesByGroup.map((group) => {
              const subtotal = group.items.reduce((acc, e) => acc + e.amount, 0);
              return (
                <div key={group.key} className="flex flex-col gap-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-semibold text-foreground-faint uppercase tracking-wide">
                      {group.label}
                    </span>
                    <span className="text-xs font-semibold text-red-400">
                      {formatBRL(subtotal)}
                    </span>
                  </div>
                  <div className="rounded-xl border border-line bg-surface overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-foreground-faint text-xs uppercase tracking-wide border-b border-line">
                          <th className="px-4 py-3 font-medium">Descrição</th>
                          <th className="px-4 py-3 font-medium">Vencimento</th>
                          <th className="px-4 py-3 font-medium">Valor</th>
                          <th className="px-4 py-3 font-medium"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.items.map((e) => (
                          <tr key={e.id} className="border-b border-line last:border-0">
                            <td className="px-4 py-3 font-medium">
                              {e.description}
                              {(e.client || e.project) && (
                                <div className="text-xs text-foreground-faint font-normal">
                                  {e.client?.name ?? e.project?.title}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-foreground-faint">
                              {(e.dueDate ?? e.date).toLocaleDateString("pt-BR")}
                            </td>
                            <td className="px-4 py-3 font-semibold text-red-400">
                              {formatBRL(e.amount)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <form action={markExpensePaid.bind(null, e.id)}>
                                <button
                                  type="submit"
                                  className="text-xs font-medium text-green hover:underline"
                                >
                                  Marcar pago
                                </button>
                              </form>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
