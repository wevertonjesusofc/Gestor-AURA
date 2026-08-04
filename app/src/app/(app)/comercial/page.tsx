import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { StatCard, formatBRL } from "@/components/StatCard";
import { LeadForm } from "./LeadForm";
import { KanbanBoard } from "./KanbanBoard";

export default async function ComercialPage() {
  const session = await requireSession();
  const companyId = session.user.companyId;

  const leads = await db.lead.findMany({
    where: { companyId },
    orderBy: { createdAt: "desc" },
  });

  const total = leads.length;
  const fechados = leads.filter((l) => l.stage === "fechado").length;
  const perdidos = leads.filter((l) => l.stage === "perdido").length;
  const decididos = fechados + perdidos;
  const conversao = decididos > 0 ? (fechados / decididos) * 100 : 0;
  const valorPipeline = leads
    .filter((l) => l.stage !== "fechado" && l.stage !== "perdido")
    .reduce((acc, l) => acc + (l.value ?? 0), 0);

  const leadsComCusto = leads.filter((l) => l.adCost != null && l.adCost > 0);
  const totalInvestido = leadsComCusto.reduce((acc, l) => acc + (l.adCost ?? 0), 0);
  const cacMedio = leadsComCusto.length > 0 ? totalInvestido / leadsComCusto.length : null;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Comercial</h1>
        <p className="text-sm text-foreground-dim mt-1">
          Arraste os cards entre as colunas conforme a negociação avança.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Leads no funil" value={String(total)} />
        <StatCard
          label="Taxa de conversão"
          value={`${conversao.toFixed(0)}%`}
          accent={conversao >= 50}
        />
        <StatCard label="Valor em aberto" value={formatBRL(valorPipeline)} />
        <StatCard
          label="CAC médio"
          value={cacMedio != null ? formatBRL(cacMedio) : "—"}
          hint={cacMedio == null ? "Preencha o custo do lead pra calcular" : undefined}
        />
      </div>

      <LeadForm />

      <KanbanBoard initialLeads={leads} />
    </div>
  );
}
