import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { formatBRL, StatCard } from "@/components/StatCard";
import { ClientStatusSelect } from "../ClientStatusSelect";

const PROJECT_STATUS_LABELS: Record<string, string> = {
  orcamento: "Orçamento",
  contratado: "Contratado",
  em_producao: "Em produção",
  entregue: "Entregue",
};

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  contrato: "Contrato",
  nota_fiscal: "Nota fiscal",
  outro: "Outro",
};

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireSession();
  const companyId = session.user.companyId;

  const client = await db.client.findFirst({
    where: { id, companyId },
  });
  if (!client) notFound();

  const [projects, financeEntries, documents] = await Promise.all([
    db.project.findMany({
      where: { clientId: id, companyId },
      orderBy: { createdAt: "desc" },
    }),
    db.financeEntry.findMany({
      where: { clientId: id, companyId },
      orderBy: { date: "desc" },
    }),
    db.document.findMany({
      where: { clientId: id, companyId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const receita = financeEntries
    .filter((e) => e.type === "receita" && e.paid)
    .reduce((acc, e) => acc + e.amount, 0);
  const despesa = financeEntries
    .filter((e) => e.type === "despesa" && e.paid)
    .reduce((acc, e) => acc + e.amount, 0);
  const margem = receita - despesa;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/clientes" className="text-xs text-foreground-faint hover:text-foreground">
            ← Clientes
          </Link>
          <h1 className="text-2xl font-bold tracking-tight mt-1">{client.name}</h1>
          <p className="text-sm text-foreground-dim mt-1">
            {client.email || client.phone || "Sem contato cadastrado"}
          </p>
        </div>
        <ClientStatusSelect id={client.id} status={client.status} />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Faturado" value={formatBRL(receita)} accent />
        <StatCard label="Despesas ligadas" value={formatBRL(despesa)} />
        <StatCard
          label="Margem com o cliente"
          value={formatBRL(margem)}
          accent={margem >= 0}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-sm">Projetos</h2>
            <Link href="/projetos" className="text-xs text-green font-medium">
              Ver todos
            </Link>
          </div>
          {projects.length === 0 ? (
            <p className="text-sm text-foreground-faint">
              Nenhum projeto com este cliente ainda.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {projects.map((p) => (
                <li key={p.id} className="flex items-center justify-between text-sm">
                  <Link href={`/projetos/${p.id}`} className="font-medium hover:text-green">
                    {p.title}
                  </Link>
                  <span className="text-xs text-foreground-faint">
                    {PROJECT_STATUS_LABELS[p.status] ?? p.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-sm">Documentos</h2>
            <Link href="/documentos" className="text-xs text-green font-medium">
              Ver todos
            </Link>
          </div>
          {documents.length === 0 ? (
            <p className="text-sm text-foreground-faint">
              Nenhum documento vinculado ainda.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {documents.map((d) => (
                <li key={d.id} className="flex items-center justify-between text-sm">
                  <span className="font-medium">
                    {d.title}
                    {d.fileUrl && (
                      <a
                        href={d.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 text-xs text-green hover:underline font-normal"
                      >
                        Ver PDF
                      </a>
                    )}
                  </span>
                  <span className="text-xs text-foreground-faint">
                    {DOCUMENT_TYPE_LABELS[d.type] ?? d.type}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-line bg-surface overflow-hidden">
        <h2 className="font-semibold text-sm p-5 pb-0">Histórico financeiro</h2>
        {financeEntries.length === 0 ? (
          <p className="text-sm text-foreground-faint p-5">
            Nenhum lançamento vinculado a este cliente ainda.
          </p>
        ) : (
          <table className="w-full text-sm mt-2">
            <thead>
              <tr className="text-left text-foreground-faint text-xs uppercase tracking-wide border-b border-line">
                <th className="px-5 py-3 font-medium">Descrição</th>
                <th className="px-5 py-3 font-medium">Data</th>
                <th className="px-5 py-3 font-medium">Valor</th>
              </tr>
            </thead>
            <tbody>
              {financeEntries.map((entry) => (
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
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
