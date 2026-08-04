import Link from "next/link";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { computeActions, applyPreferences } from "@/lib/aura-actions";
import { ActionCard } from "./ActionCard";

export default async function AcoesPage() {
  const session = await requireSession();
  const companyId = session.user.companyId;
  const now = new Date();

  const [financeEntries, projects, leads, clients, agendaEvents, documents, preferences] =
    await Promise.all([
      db.financeEntry.findMany({
        where: { companyId },
        select: {
          id: true,
          type: true,
          paid: true,
          dueDate: true,
          date: true,
          amount: true,
          description: true,
          clientId: true,
          projectId: true,
        },
      }),
      db.project.findMany({
        where: { companyId },
        select: {
          id: true,
          title: true,
          status: true,
          value: true,
          endDate: true,
          team: true,
        },
      }),
      db.lead.findMany({
        where: { companyId },
        select: { id: true, name: true, stage: true, createdAt: true },
      }),
      db.client.findMany({
        where: { companyId },
        select: { id: true, name: true, status: true },
      }),
      db.agendaEvent.findMany({
        where: { companyId },
        select: { id: true, title: true, date: true },
      }),
      db.document.findMany({
        where: { companyId },
        select: { id: true, title: true, status: true },
      }),
      db.auraActionPreference.findMany({ where: { companyId } }),
    ]);

  const { urgente, atencao, andamento } = computeActions({
    now,
    financeEntries,
    projects,
    leads,
    clients,
    agendaEvents,
    documents,
  });

  const urgenteVisivel = applyPreferences(urgente, preferences, now);
  const atencaoVisivel = applyPreferences(atencao, preferences, now);
  const semPendencias = urgenteVisivel.length === 0 && atencaoVisivel.length === 0;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Central de Ações</h1>
        <p className="text-sm text-foreground-dim mt-1">
          Tudo o que precisa da sua atenção em um só lugar.
        </p>
      </div>

      {semPendencias ? (
        <div className="rounded-xl border border-line bg-surface p-8 text-center flex flex-col items-center gap-2">
          <p className="text-base font-semibold">Tudo em ordem.</p>
          <p className="text-sm text-foreground-faint max-w-md">
            Não encontramos pendências prioritárias neste momento. Continue
            registrando projetos, clientes e movimentações para que a Aura
            acompanhe a operação da sua empresa.
          </p>
        </div>
      ) : (
        <>
          {urgenteVisivel.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-sm font-semibold text-red-400 flex items-center gap-2">
                🔴 Urgente
              </h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {urgenteVisivel.map((a) => (
                  <ActionCard key={a.actionKey} action={a} />
                ))}
              </div>
            </section>
          )}

          {atencaoVisivel.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-sm font-semibold text-yellow-400 flex items-center gap-2">
                🟡 Atenção
              </h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {atencaoVisivel.map((a) => (
                  <ActionCard key={a.actionKey} action={a} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {andamento.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-green flex items-center gap-2">
            🟢 Em andamento
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {andamento.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className="rounded-xl border border-line bg-surface p-4 hover:border-green/40 transition-colors"
              >
                <p className="text-xs font-medium text-foreground-faint uppercase tracking-wide">
                  {item.label}
                </p>
                <p className="text-2xl font-bold tracking-tight mt-1">{item.value}</p>
                <p className="text-xs text-foreground-faint mt-1">{item.hint}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
