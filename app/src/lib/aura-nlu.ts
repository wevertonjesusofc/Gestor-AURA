import { formatBRL } from "@/components/StatCard";

export type ParsedCommand =
  | { intent: "despesa"; amount: number; description: string }
  | { intent: "receita"; amount: number; description: string }
  | { intent: "agenda"; title: string; date: Date }
  | { intent: "pergunta_lucro" }
  | { intent: "pergunta_receita" }
  | { intent: "pergunta_despesa" }
  | { intent: "pergunta_cliente"; name: string }
  | { intent: "pergunta_projeto"; name: string }
  | { intent: "pergunta_equipamento"; name: string }
  | { intent: "novo_cliente"; name: string }
  | { intent: "novo_lead"; name: string }
  | { intent: "desconhecido" };

// Intents que gravam dado (em oposição às "pergunta_*", que só leem). Usado
// pelo chat, pelo Comando Rápido e pelo WhatsApp pra decidir quando exigir
// confirmação antes de executar.
export const WRITE_INTENTS = new Set<ParsedCommand["intent"]>([
  "despesa",
  "receita",
  "agenda",
  "novo_cliente",
  "novo_lead",
]);

function extractAmount(text: string): number | null {
  const match = text.match(/(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/);
  if (!match) return null;
  const raw = match[1];
  const normalized = raw.includes(",")
    ? raw.replace(/\./g, "").replace(",", ".")
    : raw;
  const value = parseFloat(normalized);
  return Number.isFinite(value) ? value : null;
}

function stripAmountAndTriggers(text: string, triggers: string[]): string {
  let cleaned = text;
  for (const t of triggers) {
    cleaned = cleaned.replace(new RegExp(`\\b${t}\\b`, "gi"), "");
  }
  cleaned = cleaned.replace(/r\$/gi, "");
  cleaned = cleaned.replace(/(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/, "");
  return cleaned.replace(/\s+/g, " ").replace(/^[\s,.-]+|[\s,.-]+$/g, "").trim();
}

function stripQuestionTail(text: string): string {
  return text.replace(/[\?\.!]+$/g, "").trim();
}

function parseRelativeDate(text: string): Date {
  const now = new Date();
  const result = new Date(now);

  if (/depois de amanh[ãa]/i.test(text)) {
    result.setDate(result.getDate() + 2);
  } else if (/amanh[ãa]/i.test(text)) {
    result.setDate(result.getDate() + 1);
  } else if (/\bhoje\b/i.test(text)) {
    // keep today
  } else {
    result.setDate(result.getDate() + 1);
  }

  const timeMatch = text.match(/(\d{1,2})\s*[:h]\s*(\d{2})?/);
  if (timeMatch) {
    const hour = Math.min(23, parseInt(timeMatch[1], 10));
    const minute = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
    result.setHours(hour, minute, 0, 0);
  } else {
    result.setHours(9, 0, 0, 0);
  }

  return result;
}

export function parseCommand(rawText: string): ParsedCommand {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  // Memória empresarial — perguntas sobre cliente/projeto específico vêm primeiro,
  // antes das perguntas genéricas de lucro/receita/despesa.
  const clienteMatch = text.match(/cliente\s+(.+?)\s*[\?\.]?$/i);
  if (clienteMatch && /(fatur|lucro|recebemos|ganhamos)/i.test(lower)) {
    return { intent: "pergunta_cliente", name: stripQuestionTail(clienteMatch[1]) };
  }

  const projetoMatch = text.match(/projeto\s+(?:d[eo]\s+)?(.+?)\s*[\?\.]?$/i);
  if (projetoMatch && /(fatur|lucro)/i.test(lower)) {
    return { intent: "pergunta_projeto", name: stripQuestionTail(projetoMatch[1]) };
  }

  const equipamentoMatch = text.match(
    /quando (?:usamos|foi a última vez que usamos)\s+(?:o|a)?\s*(.+?)\s*[\?\.]?$/i
  );
  if (equipamentoMatch) {
    return {
      intent: "pergunta_equipamento",
      name: stripQuestionTail(equipamentoMatch[1]),
    };
  }

  if (/quanto (lucrei|foi o lucro|de lucro)/i.test(lower)) {
    return { intent: "pergunta_lucro" };
  }
  if (/quanto (tenho|vou) receber|quanto (recebi|entrou)/i.test(lower)) {
    return { intent: "pergunta_receita" };
  }
  if (/quanto gastei|quanto (foi a|de) despesa/i.test(lower)) {
    return { intent: "pergunta_despesa" };
  }

  const novoClienteMatch = text.match(
    /\b(?:novo cliente|cadastr[ae]r? (?:o )?cliente|adiciona(?:r)? (?:o )?cliente)\s+(.+?)\s*[\?\.]?$/i
  );
  if (novoClienteMatch) {
    return { intent: "novo_cliente", name: stripQuestionTail(novoClienteMatch[1]) };
  }

  const novoLeadMatch = text.match(
    /\b(?:novo lead|cadastr[ae]r? (?:o )?lead|adiciona(?:r)? (?:o )?lead)\s+(.+?)\s*[\?\.]?$/i
  );
  if (novoLeadMatch) {
    return { intent: "novo_lead", name: stripQuestionTail(novoLeadMatch[1]) };
  }

  if (/\b(gastei|paguei|comprei)\b/i.test(lower)) {
    const amount = extractAmount(lower);
    if (amount != null) {
      const description = stripAmountAndTriggers(text, ["gastei", "paguei", "comprei", "com", "em"]);
      return {
        intent: "despesa",
        amount,
        description: description || "Despesa registrada pela Aura",
      };
    }
  }

  if (/\b(recebi|entrou|caiu)\b/i.test(lower)) {
    const amount = extractAmount(lower);
    if (amount != null) {
      const description = stripAmountAndTriggers(text, ["recebi", "entrou", "caiu", "de", "do"]);
      return {
        intent: "receita",
        amount,
        description: description || "Recebimento registrado pela Aura",
      };
    }
  }

  if (/\b(agenda|agendar|marcar|marca)\b/i.test(lower)) {
    const date = parseRelativeDate(lower);
    const title = stripAmountAndTriggers(text, [
      "agenda",
      "agendar",
      "marcar",
      "marca",
      "uma",
      "um",
      "para",
      "amanh[ãa]",
      "depois de amanh[ãa]",
      "hoje",
      "[àa]s",
    ]).replace(/\d{1,2}\s*[:h]\s*\d{0,2}/g, "").trim();

    return {
      intent: "agenda",
      title: title || "Compromisso agendado pela Aura",
      date,
    };
  }

  return { intent: "desconhecido" };
}

// Descrição em texto de um comando de escrita, pra mostrar num prompt de
// confirmação ("Entendi: X. Confirmar?"). Usado pelo Comando Rápido e pelo
// fluxo de confirmação do WhatsApp — mesma frase nos dois lugares.
export function describeParsedCommand(command: ParsedCommand): string | null {
  switch (command.intent) {
    case "despesa":
      return `Despesa de ${formatBRL(command.amount)} — ${command.description}`;
    case "receita":
      return `Recebimento de ${formatBRL(command.amount)} — ${command.description}`;
    case "agenda":
      return `Compromisso "${command.title}" em ${command.date.toLocaleDateString("pt-BR")} às ${command.date.toLocaleTimeString(
        "pt-BR",
        { hour: "2-digit", minute: "2-digit" }
      )}`;
    case "novo_cliente":
      return `Novo cliente: ${command.name}`;
    case "novo_lead":
      return `Novo lead: ${command.name}`;
    default:
      return null;
  }
}
