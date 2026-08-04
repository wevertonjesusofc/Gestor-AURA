import { formatBRL } from "@/components/StatCard";

export type AuraActionPriority = "urgente" | "atencao";

export type AuraAction = {
  actionKey: string;
  priority: AuraActionPriority;
  title: string;
  description: string;
  module: "financeiro" | "contas" | "projetos" | "comercial" | "clientes" | "documentos";
  entityType: string;
  entityId: string;
  referenceDate: Date | null;
  href: string;
  suggestedAction: string;
};

export type AndamentoItem = {
  key: string;
  label: string;
  value: string;
  hint: string;
  href: string;
};

export type ActionPreferenceLite = {
  actionKey: string;
  snoozedUntil: Date | null;
  resolvedAt: Date | null;
};

type FinanceEntryLite = {
  id: string;
  type: string;
  paid: boolean;
  dueDate: Date | null;
  date: Date;
  amount: number;
  description: string;
  clientId: string | null;
  projectId: string | null;
};

type ProjectLite = {
  id: string;
  title: string;
  status: string;
  value: number | null;
  endDate: Date | null;
  team: string | null;
};

type LeadLite = {
  id: string;
  name: string;
  stage: string;
  createdAt: Date;
};

type ClientLite = {
  id: string;
  name: string;
  status: string;
};

type AgendaEventLite = {
  id: string;
  title: string;
  date: Date;
};

type DocumentLite = {
  id: string;
  title: string;
  status: string;
};

export type ComputeActionsInput = {
  now: Date;
  financeEntries: FinanceEntryLite[];
  projects: ProjectLite[];
  leads: LeadLite[];
  clients: ClientLite[];
  agendaEvents: AgendaEventLite[];
  documents: DocumentLite[];
};

const DAY_MS = 24 * 60 * 60 * 1000;

function hoursSince(now: Date, date: Date) {
  return (now.getTime() - date.getTime()) / (60 * 60 * 1000);
}

function fmtDate(date: Date) {
  return date.toLocaleDateString("pt-BR");
}

const PROJETO_STATUS_ATIVO = ["orcamento", "contratado", "em_producao"];

export function computeActions({
  now,
  financeEntries,
  projects,
  leads,
  clients,
  agendaEvents,
  documents,
}: ComputeActionsInput): {
  urgente: AuraAction[];
  atencao: AuraAction[];
  andamento: AndamentoItem[];
} {
  const urgente: AuraAction[] = [];
  const atencao: AuraAction[] = [];

  const emTresDias = new Date(now.getTime() + 3 * DAY_MS);

  // --- Contas a pagar (despesas pendentes) ---
  const despesasPendentes = financeEntries.filter(
    (e) => e.type === "despesa" && !e.paid
  );
  for (const e of despesasPendentes) {
    if (!e.dueDate) continue;
    if (e.dueDate < now) {
      urgente.push({
        actionKey: `conta_vencida:financeEntry:${e.id}`,
        priority: "urgente",
        title: `Pagamento de ${formatBRL(e.amount)} está vencido`,
        description: `"${e.description}" venceu em ${fmtDate(e.dueDate)} e ainda não foi pago.`,
        module: "contas",
        entityType: "financeEntry",
        entityId: e.id,
        referenceDate: e.dueDate,
        href: "/contas",
        suggestedAction: "Marcar como pago ou renegociar o prazo.",
      });
    } else if (e.dueDate <= emTresDias) {
      atencao.push({
        actionKey: `conta_a_vencer:financeEntry:${e.id}`,
        priority: "atencao",
        title: `Pagamento de ${formatBRL(e.amount)} vence em breve`,
        description: `"${e.description}" vence em ${fmtDate(e.dueDate)}.`,
        module: "contas",
        entityType: "financeEntry",
        entityId: e.id,
        referenceDate: e.dueDate,
        href: "/contas",
        suggestedAction: "Organize o pagamento antes do vencimento.",
      });
    }
  }

  // --- Projetos: prazo e custo ---
  const despesaRealizadaPorProjeto = new Map<string, number>();
  for (const e of financeEntries) {
    if (e.type !== "despesa" || !e.paid || !e.projectId) continue;
    despesaRealizadaPorProjeto.set(
      e.projectId,
      (despesaRealizadaPorProjeto.get(e.projectId) ?? 0) + e.amount
    );
  }

  for (const p of projects) {
    if (p.status !== "entregue" && p.endDate) {
      if (p.endDate < now) {
        urgente.push({
          actionKey: `projeto_atrasado:project:${p.id}`,
          priority: "urgente",
          title: `Projeto "${p.title}" está com o prazo vencido`,
          description: `A entrega estava marcada para ${fmtDate(p.endDate)} e o projeto ainda não foi concluído.`,
          module: "projetos",
          entityType: "project",
          entityId: p.id,
          referenceDate: p.endDate,
          href: `/projetos/${p.id}`,
          suggestedAction: "Atualize o prazo ou marque como entregue.",
        });
      } else if (p.endDate <= emTresDias) {
        atencao.push({
          actionKey: `projeto_prazo_proximo:project:${p.id}`,
          priority: "atencao",
          title: `Projeto "${p.title}" está com prazo próximo`,
          description: `A entrega está marcada para ${fmtDate(p.endDate)}.`,
          module: "projetos",
          entityType: "project",
          entityId: p.id,
          referenceDate: p.endDate,
          href: `/projetos/${p.id}`,
          suggestedAction: "Confira se está tudo pronto para a entrega.",
        });
      }
    }

    if (PROJETO_STATUS_ATIVO.includes(p.status)) {
      if (!p.team) {
        atencao.push({
          actionKey: `projeto_sem_equipe:project:${p.id}`,
          priority: "atencao",
          title: `Projeto "${p.title}" está sem equipe definida`,
          description: "Nenhum freelancer ou membro de equipe foi registrado ainda.",
          module: "projetos",
          entityType: "project",
          entityId: p.id,
          referenceDate: null,
          href: `/projetos/${p.id}`,
          suggestedAction: "Defina quem vai trabalhar nesse projeto.",
        });
      }
      if (!p.endDate) {
        atencao.push({
          actionKey: `projeto_sem_prazo:project:${p.id}`,
          priority: "atencao",
          title: `Projeto "${p.title}" está sem prazo definido`,
          description: "Nenhuma data de entrega foi registrada ainda.",
          module: "projetos",
          entityType: "project",
          entityId: p.id,
          referenceDate: null,
          href: `/projetos/${p.id}`,
          suggestedAction: "Defina uma data de entrega.",
        });
      }
    }

    if (p.value != null && p.value > 0) {
      const despesaRealizada = despesaRealizadaPorProjeto.get(p.id) ?? 0;
      if (despesaRealizada > p.value) {
        urgente.push({
          actionKey: `projeto_margem_negativa:project:${p.id}`,
          priority: "urgente",
          title: `Projeto "${p.title}" está com custo acima do previsto`,
          description: `Os custos já realizados (${formatBRL(despesaRealizada)}) passaram o valor do contrato (${formatBRL(p.value)}).`,
          module: "projetos",
          entityType: "project",
          entityId: p.id,
          referenceDate: null,
          href: `/projetos/${p.id}`,
          suggestedAction: "Revise os custos desse projeto.",
        });
      }
    }
  }

  // --- Comercial: leads parados ---
  for (const l of leads) {
    if (l.stage === "fechado" || l.stage === "perdido") continue;
    const parado = hoursSince(now, l.createdAt);
    if (parado > 48) {
      urgente.push({
        actionKey: `lead_parado:lead:${l.id}`,
        priority: "urgente",
        title: `${l.name} está sem retorno há mais de 2 dias`,
        description: "Esse lead pode esfriar — considere um contato hoje.",
        module: "comercial",
        entityType: "lead",
        entityId: l.id,
        referenceDate: l.createdAt,
        href: "/comercial",
        suggestedAction: "Entre em contato ainda hoje.",
      });
    } else if (parado > 24) {
      atencao.push({
        actionKey: `lead_parado:lead:${l.id}`,
        priority: "atencao",
        title: `${l.name} está parado há mais de 24 horas`,
        description: "Um follow-up rápido pode reaquecer essa negociação.",
        module: "comercial",
        entityType: "lead",
        entityId: l.id,
        referenceDate: l.createdAt,
        href: "/comercial",
        suggestedAction: "Envie uma mensagem de follow-up.",
      });
    }
  }

  // --- Clientes ---
  const clientesAtrasadosIds = new Set<string>();
  for (const c of clients) {
    if (c.status === "atrasado") {
      clientesAtrasadosIds.add(c.id);
      urgente.push({
        actionKey: `cliente_atrasado:client:${c.id}`,
        priority: "urgente",
        title: `${c.name} está com pagamento atrasado`,
        description: "O cliente está marcado como atrasado — vale entrar em contato.",
        module: "clientes",
        entityType: "client",
        entityId: c.id,
        referenceDate: null,
        href: `/clientes/${c.id}`,
        suggestedAction: "Entre em contato para cobrar ou renegociar.",
      });
    }
  }

  const clientesComPendencia = new Set(
    financeEntries
      .filter((e) => e.type === "receita" && !e.paid && e.clientId)
      .map((e) => e.clientId as string)
  );
  for (const clientId of clientesComPendencia) {
    if (clientesAtrasadosIds.has(clientId)) continue;
    const client = clients.find((c) => c.id === clientId);
    if (!client) continue;
    atencao.push({
      actionKey: `cliente_pendente:client:${client.id}`,
      priority: "atencao",
      title: `${client.name} tem valores pendentes`,
      description: "Existe recebimento previsto ainda não confirmado para esse cliente.",
      module: "clientes",
      entityType: "client",
      entityId: client.id,
      referenceDate: null,
      href: `/clientes/${client.id}`,
      suggestedAction: "Acompanhe o recebimento previsto.",
    });
  }

  // --- Documentos ---
  for (const d of documents) {
    if (d.status !== "pendente") continue;
    atencao.push({
      actionKey: `documento_pendente:document:${d.id}`,
      priority: "atencao",
      title: `Documento "${d.title}" ainda não foi anexado`,
      description: "Esse documento está registrado como pendente.",
      module: "documentos",
      entityType: "document",
      entityId: d.id,
      referenceDate: null,
      href: "/documentos",
      suggestedAction: "Anexe ou atualize o status do documento.",
    });
  }

  // --- Em andamento (informativo, sem adiar/resolver) ---
  const projetosAtivos = projects.filter((p) => PROJETO_STATUS_ATIVO.includes(p.status));
  const eventosFuturos = agendaEvents.filter((ev) => ev.date >= now);
  const leadsNegociando = leads.filter((l) => l.stage === "proposta");
  const contasPrevistas = financeEntries.filter((e) => !e.paid);

  const andamento: AndamentoItem[] = [
    {
      key: "projetos_ativos",
      label: "Projetos ativos",
      value: String(projetosAtivos.length),
      hint: "Em orçamento, contratados ou em produção.",
      href: "/projetos",
    },
    {
      key: "proximos_eventos",
      label: "Próximos eventos",
      value: String(eventosFuturos.length),
      hint: "Compromissos futuros na agenda.",
      href: "/agenda",
    },
    {
      key: "leads_negociando",
      label: "Leads em negociação",
      value: String(leadsNegociando.length),
      hint: "Propostas em andamento no funil.",
      href: "/comercial",
    },
    {
      key: "contas_previstas",
      label: "Contas previstas",
      value: String(contasPrevistas.length),
      hint: "Lançamentos ainda não realizados (a pagar e a receber).",
      href: "/contas",
    },
  ].filter((item) => item.value !== "0");

  return { urgente, atencao, andamento };
}

export function applyPreferences(
  actions: AuraAction[],
  preferences: ActionPreferenceLite[],
  now: Date
): AuraAction[] {
  const byKey = new Map(preferences.map((p) => [p.actionKey, p]));
  const RESOLVED_COOLDOWN_MS = 7 * DAY_MS;

  return actions.filter((action) => {
    const pref = byKey.get(action.actionKey);
    if (!pref) return true;
    if (pref.snoozedUntil && pref.snoozedUntil > now) return false;
    if (pref.resolvedAt && now.getTime() - pref.resolvedAt.getTime() < RESOLVED_COOLDOWN_MS) {
      return false;
    }
    return true;
  });
}
