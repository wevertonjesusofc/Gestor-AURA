import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import type { ParsedCommand } from "@/lib/aura-nlu";
import { formatBRL } from "@/components/StatCard";

export { WRITE_INTENTS } from "@/lib/aura-nlu";

// Motor de execução único da Aura: recebe um comando já interpretado
// (lib/aura-nlu.ts) e um companyId, e faz a ação real. Usado pelo chat
// (/aura), pelo Comando Rápido (Cmd/Ctrl+K) e pelo WhatsApp — todos chamam
// esta mesma função, nunca uma lógica financeira paralela.
export async function executeCommand(
  companyId: string,
  command: ParsedCommand
): Promise<{ reply: string }> {
  switch (command.intent) {
    case "despesa": {
      await db.financeEntry.create({
        data: {
          type: "despesa",
          description: command.description,
          amount: command.amount,
          date: new Date(),
          companyId,
        },
      });
      revalidatePath("/financeiro");
      revalidatePath("/dashboard");
      return {
        reply: `Registrado: despesa de ${formatBRL(command.amount)} — ${command.description}. Já atualizei o financeiro.`,
      };
    }

    case "receita": {
      await db.financeEntry.create({
        data: {
          type: "receita",
          description: command.description,
          amount: command.amount,
          date: new Date(),
          companyId,
        },
      });
      revalidatePath("/financeiro");
      revalidatePath("/dashboard");
      return {
        reply: `Recebimento de ${formatBRL(command.amount)} registrado — ${command.description}. Saldo atualizado.`,
      };
    }

    case "agenda": {
      await db.agendaEvent.create({
        data: {
          title: command.title,
          date: command.date,
          companyId,
        },
      });
      revalidatePath("/agenda");
      revalidatePath("/dashboard");
      return {
        reply: `Agendado: "${command.title}" em ${command.date.toLocaleDateString(
          "pt-BR"
        )} às ${command.date.toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        })}.`,
      };
    }

    case "pergunta_lucro": {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const entries = await db.financeEntry.findMany({
        where: { companyId, date: { gte: startOfMonth } },
      });
      const receita = entries
        .filter((e) => e.type === "receita")
        .reduce((acc, e) => acc + e.amount, 0);
      const despesa = entries
        .filter((e) => e.type === "despesa")
        .reduce((acc, e) => acc + e.amount, 0);
      return {
        reply: `Este mês seu lucro é ${formatBRL(receita - despesa)} (receita de ${formatBRL(
          receita
        )} menos despesa de ${formatBRL(despesa)}).`,
      };
    }

    case "pergunta_receita": {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const receita = await db.financeEntry.aggregate({
        where: { companyId, type: "receita", date: { gte: startOfMonth } },
        _sum: { amount: true },
      });
      return {
        reply: `Você recebeu ${formatBRL(receita._sum.amount ?? 0)} este mês.`,
      };
    }

    case "pergunta_despesa": {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const despesa = await db.financeEntry.aggregate({
        where: { companyId, type: "despesa", date: { gte: startOfMonth } },
        _sum: { amount: true },
      });
      return {
        reply: `Você gastou ${formatBRL(despesa._sum.amount ?? 0)} este mês.`,
      };
    }

    case "pergunta_cliente": {
      const client = await db.client.findFirst({
        where: { companyId, name: { contains: command.name } },
      });
      if (!client) {
        return {
          reply: `Não encontrei nenhum cliente chamado "${command.name}".`,
        };
      }
      const entries = await db.financeEntry.findMany({
        where: { companyId, clientId: client.id },
      });
      const receita = entries
        .filter((e) => e.type === "receita")
        .reduce((acc, e) => acc + e.amount, 0);
      const despesa = entries
        .filter((e) => e.type === "despesa")
        .reduce((acc, e) => acc + e.amount, 0);
      return {
        reply: `Com ${client.name} você já faturou ${formatBRL(receita)} e teve ${formatBRL(
          despesa
        )} em despesas — lucro de ${formatBRL(receita - despesa)}.`,
      };
    }

    case "pergunta_projeto": {
      const project = await db.project.findFirst({
        where: { companyId, title: { contains: command.name } },
      });
      if (!project) {
        return {
          reply: `Não encontrei nenhum projeto chamado "${command.name}".`,
        };
      }
      const entries = await db.financeEntry.findMany({
        where: { companyId, projectId: project.id },
      });
      const receita = entries
        .filter((e) => e.type === "receita")
        .reduce((acc, e) => acc + e.amount, 0);
      const despesa = entries
        .filter((e) => e.type === "despesa")
        .reduce((acc, e) => acc + e.amount, 0);
      return {
        reply: `O projeto "${project.title}" faturou ${formatBRL(receita)} e teve ${formatBRL(
          despesa
        )} em despesas — lucro de ${formatBRL(receita - despesa)}.`,
      };
    }

    case "pergunta_equipamento": {
      const project = await db.project.findFirst({
        where: {
          companyId,
          equipment: { contains: command.name },
        },
        orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
      });
      if (!project) {
        return {
          reply: `Não achei nenhum projeto com "${command.name}" registrado nos equipamentos.`,
        };
      }
      const when = project.startDate ?? project.createdAt;
      return {
        reply: `A última vez que usamos "${command.name}" foi no projeto "${project.title}", em ${when.toLocaleDateString(
          "pt-BR"
        )}.`,
      };
    }

    case "novo_cliente": {
      await db.client.create({
        data: { name: command.name, companyId },
      });
      revalidatePath("/clientes");
      revalidatePath("/dashboard");
      return {
        reply: `Cliente "${command.name}" cadastrado.`,
      };
    }

    case "novo_lead": {
      await db.lead.create({
        data: { name: command.name, companyId },
      });
      revalidatePath("/comercial");
      return {
        reply: `Lead "${command.name}" adicionado ao seu funil comercial.`,
      };
    }

    default:
      return {
        reply:
          "Ainda não entendi esse comando. Tente algo como \"gastei R$50 com gasolina\", \"recebi R$200 do cliente João\", \"agenda uma gravação amanhã às 14h\" ou \"quanto lucrei este mês?\".",
      };
  }
}
