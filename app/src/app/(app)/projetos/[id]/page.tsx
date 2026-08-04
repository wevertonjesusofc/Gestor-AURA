import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { formatBRL, StatCard } from "@/components/StatCard";
import { ProjectStatusSelect } from "../ProjectStatusSelect";
import { ProductionForm } from "./ProductionForm";
import { Checklist } from "./Checklist";
import { PaymentForm } from "./PaymentForm";
import { EditProjectForm } from "./EditProjectForm";
import { markPaymentReceived } from "../actions";

const PAYMENT_STATUS: Record<string, { label: string; style: string }> = {
  pendente: { label: "Pendente", style: "bg-white/5 text-foreground-faint" },
  parcial: { label: "Parcialmente pago", style: "bg-yellow-500/10 text-yellow-400" },
  pago: { label: "Pago", style: "bg-green-dim text-green" },
};

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireSession();

  const project = await db.project.findFirst({
    where: { id, companyId: session.user.companyId },
    include: {
      client: { select: { name: true } },
      checklistItems: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!project) notFound();

  const clients = await db.client.findMany({
    where: { companyId: session.user.companyId },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  const payments = await db.financeEntry.findMany({
    where: { projectId: project.id, type: "receita" },
    orderBy: { date: "desc" },
  });

  const recebidos = payments.filter((p) => p.paid);
  const previstos = payments.filter((p) => !p.paid);
  const recebido = recebidos.reduce((acc, p) => acc + p.amount, 0);
  const valorContrato = project.value ?? 0;
  const saldo = valorContrato - recebido;
  const paymentStatus =
    valorContrato <= 0
      ? null
      : recebido <= 0
      ? "pendente"
      : recebido >= valorContrato
      ? "pago"
      : "parcial";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/projetos" className="text-xs text-foreground-faint hover:text-foreground">
            ← Projetos
          </Link>
          <EditProjectForm
            projectId={project.id}
            title={project.title}
            value={project.value}
            clientId={project.clientId}
            clientName={project.client?.name ?? null}
            clients={clients}
          />
        </div>
        <ProjectStatusSelect id={project.id} status={project.status} />
      </div>

      {valorContrato > 0 && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-4">
            <StatCard label="Valor do contrato" value={formatBRL(valorContrato)} />
            <StatCard label="Recebido" value={formatBRL(recebido)} accent />
            <StatCard
              label="Saldo a receber"
              value={formatBRL(Math.max(saldo, 0))}
              accent={saldo <= 0}
            />
          </div>

          <div className="rounded-xl border border-line bg-surface p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-sm">Pagamentos</h2>
              {paymentStatus && (
                <span
                  className={`text-xs font-medium px-2.5 py-1 rounded-full ${PAYMENT_STATUS[paymentStatus].style}`}
                >
                  {PAYMENT_STATUS[paymentStatus].label}
                </span>
              )}
            </div>

            <PaymentForm projectId={project.id} />

            {payments.length === 0 ? (
              <p className="text-sm text-foreground-faint">
                Nenhum pagamento registrado ainda.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {recebidos.map((p) => (
                  <li key={p.id} className="flex items-center justify-between text-sm">
                    <span className="text-foreground-faint">
                      {p.date.toLocaleDateString("pt-BR")}
                    </span>
                    <span className="font-semibold text-green">{formatBRL(p.amount)}</span>
                  </li>
                ))}
                {previstos.map((p) => (
                  <li key={p.id} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-foreground-faint">
                      Previsto para {(p.dueDate ?? p.date).toLocaleDateString("pt-BR")}
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-400">
                        Previsto
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="font-semibold text-yellow-400">
                        {formatBRL(p.amount)}
                      </span>
                      <form action={markPaymentReceived.bind(null, p.id, project.id)}>
                        <button
                          type="submit"
                          className="text-xs font-medium text-green hover:underline"
                        >
                          Marcar como recebido
                        </button>
                      </form>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <ProductionForm
          projectId={project.id}
          startDate={project.startDate}
          endDate={project.endDate}
          team={project.team}
          equipment={project.equipment}
        />
        <Checklist projectId={project.id} items={project.checklistItems} />
      </div>
    </div>
  );
}
