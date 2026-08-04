import Link from "next/link";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { StatCard, formatBRL } from "@/components/StatCard";
import {
  sumByCategory,
  marginByGroup,
  monthlyAverage,
  projectAnnual,
} from "@/lib/cfo";

export default async function FinanceiroInteligentePage() {
  const session = await requireSession();
  const companyId = session.user.companyId;

  const [entries, clients, projects] = await Promise.all([
    db.financeEntry.findMany({ where: { companyId } }),
    db.client.findMany({
      where: { companyId },
      select: { id: true, name: true },
    }),
    db.project.findMany({
      where: { companyId },
      select: { id: true, title: true },
    }),
  ]);

  // lançamentos pendentes ("a pagar"/"a receber") ainda não contam como realizados
  const realized = entries.filter((e) => e.paid);

  const custoFixo = sumByCategory(realized, "despesa", "fixo");
  const custoVariavel = sumByCategory(realized, "despesa", "variavel");

  const projectsWithValue = await db.project.findMany({
    where: { companyId, value: { not: null } },
    select: { value: true },
  });
  const ticketMedio =
    projectsWithValue.length > 0
      ? projectsWithValue.reduce((acc, p) => acc + (p.value ?? 0), 0) /
        projectsWithValue.length
      : 0;

  const contratado = projectsWithValue.reduce((acc, p) => acc + (p.value ?? 0), 0);
  const recebidoDeProjetos = entries
    .filter((e) => e.type === "receita" && e.paid && e.projectId != null)
    .reduce((acc, e) => acc + e.amount, 0);
  const aReceber = Math.max(contratado - recebidoDeProjetos, 0);

  const margemClientes = marginByGroup(realized, clients, "clientId");
  const margemProjetos = marginByGroup(
    realized,
    projects.map((p) => ({ id: p.id, name: p.title })),
    "projectId"
  );

  const burnRateMensal = monthlyAverage(realized, "despesa", 3);
  const receitaMediaMensal = monthlyAverage(realized, "receita", 3);
  const previsaoAnual = projectAnnual(receitaMediaMensal - burnRateMensal);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Financeiro Inteligente
          </h1>
          <p className="text-sm text-foreground-dim mt-1">
            A Aura analisando o financeiro da sua empresa.
          </p>
        </div>
        <Link
          href="/financeiro"
          className="text-xs font-semibold text-foreground-faint border border-line rounded-full px-4 py-2 hover:text-foreground transition-colors"
        >
          ← Voltar
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Contratado" value={formatBRL(contratado)} />
        <StatCard label="Recebido de projetos" value={formatBRL(recebidoDeProjetos)} accent />
        <StatCard
          label="A receber"
          value={formatBRL(aReceber)}
          accent={aReceber === 0}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Ticket médio" value={formatBRL(ticketMedio)} accent />
        <StatCard label="Custos fixos" value={formatBRL(custoFixo)} />
        <StatCard label="Custos variáveis" value={formatBRL(custoVariavel)} />
        <StatCard
          label="Burn rate mensal"
          value={formatBRL(burnRateMensal)}
          hint="Média de despesas dos últimos 3 meses"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <StatCard
          label="Receita média mensal"
          value={formatBRL(receitaMediaMensal)}
          hint="Média dos últimos 3 meses"
          accent
        />
        <StatCard
          label="Projeção anual de lucro"
          value={formatBRL(previsaoAnual)}
          hint="Baseada na média mensal atual"
          accent={previsaoAnual >= 0}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-line bg-surface p-5">
          <h2 className="font-semibold text-sm mb-4">Margem por cliente</h2>
          {margemClientes.length === 0 ? (
            <p className="text-sm text-foreground-faint">
              Ainda não há lançamentos vinculados a clientes.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {margemClientes.map((c) => (
                <li key={c.id} className="flex items-center justify-between text-sm">
                  <span className="font-medium">{c.name}</span>
                  <span
                    className={`font-semibold ${
                      c.margem >= 0 ? "text-green" : "text-red-400"
                    }`}
                  >
                    {formatBRL(c.margem)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-line bg-surface p-5">
          <h2 className="font-semibold text-sm mb-4">Margem por projeto</h2>
          {margemProjetos.length === 0 ? (
            <p className="text-sm text-foreground-faint">
              Ainda não há lançamentos vinculados a projetos.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {margemProjetos.map((p) => (
                <li key={p.id} className="flex items-center justify-between text-sm">
                  <span className="font-medium">{p.name}</span>
                  <span
                    className={`font-semibold ${
                      p.margem >= 0 ? "text-green" : "text-red-400"
                    }`}
                  >
                    {formatBRL(p.margem)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
