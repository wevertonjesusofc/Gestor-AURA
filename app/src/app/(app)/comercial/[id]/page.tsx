import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { formatBRL } from "@/components/StatCard";
import { formatCPF, formatCNPJ } from "@/lib/document";
import { LeadStageSelect } from "../LeadStageSelect";
import { deleteLead, convertLeadToClient } from "../actions";

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireSession();

  const lead = await db.lead.findFirst({
    where: { id, companyId: session.user.companyId },
  });
  if (!lead) notFound();

  const formattedDocument =
    lead.document && lead.documentType === "cpf"
      ? formatCPF(lead.document)
      : lead.document && lead.documentType === "cnpj"
      ? formatCNPJ(lead.document)
      : null;

  return (
    <div className="flex flex-col gap-8 max-w-xl">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/comercial" className="text-xs text-foreground-faint hover:text-foreground">
            ← Comercial
          </Link>
          <h1 className="text-2xl font-bold tracking-tight mt-1">{lead.name}</h1>
        </div>
        <LeadStageSelect id={lead.id} stage={lead.stage} />
      </div>

      <div className="rounded-xl border border-line bg-surface p-5 flex flex-col gap-3 text-sm">
        <Row label="Email" value={lead.email} />
        <Row label="Telefone" value={lead.phone} />
        <Row label="CPF/CNPJ" value={formattedDocument} />
        <Row label="Valor estimado" value={lead.value != null ? formatBRL(lead.value) : null} />
        <Row
          label="Cadastrado em"
          value={lead.createdAt.toLocaleDateString("pt-BR")}
        />
      </div>

      <div className="flex gap-3">
        {lead.stage !== "fechado" && (
          <form action={convertLeadToClient.bind(null, lead.id)}>
            <button
              type="submit"
              className="rounded-full bg-green text-[#04180d] font-semibold text-sm px-5 py-2.5"
            >
              Converter em cliente
            </button>
          </form>
        )}
        <form action={deleteLead.bind(null, lead.id)}>
          <button
            type="submit"
            className="rounded-full border border-line text-foreground-faint text-sm px-5 py-2.5 hover:text-red-400 hover:border-red-400/40"
          >
            Remover lead
          </button>
        </form>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-foreground-faint">{label}</span>
      <span className="font-medium">{value || "—"}</span>
    </div>
  );
}
