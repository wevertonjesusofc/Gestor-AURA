import { parseCommand, type ParsedCommand } from "@/lib/aura-nlu";

export type WhatsAppIntent =
  | { kind: "weekly_report" }
  | { kind: "daily_summary" }
  | { kind: "financial_summary" }
  | { kind: "commercial_summary" }
  | { kind: "project_summary" }
  | { kind: "pending_actions" }
  | { kind: "command"; command: ParsedCommand };

// Camada de intents específica do WhatsApp — os relatórios/resumos que só
// fazem sentido por lá. Comandos de registrar/consultar (despesa, receita,
// agenda, perguntas pontuais) continuam vindo do mesmo `parseCommand` que já
// roda no chat e no Comando Rápido — não há um segundo motor de regras.
export function detectWhatsAppIntent(rawText: string): WhatsAppIntent {
  const lower = rawText.toLowerCase().trim();

  if (
    /como foi (a )?minha semana|relat[oó]rio (da semana|semanal)|resumo da semana|como (est[aá]|anda) (a )?minha empresa esta semana|quanto (eu )?faturei esta semana/i.test(
      lower
    )
  ) {
    return { kind: "weekly_report" };
  }

  if (
    /como est[aá] meu dia|o que tenho hoje|minhas prioridades|o que preciso resolver/i.test(lower)
  ) {
    return { kind: "daily_summary" };
  }

  if (/como est[aá] meu financeiro/i.test(lower)) {
    return { kind: "financial_summary" };
  }

  if (/como est[aá] o comercial|resumo comercial/i.test(lower)) {
    return { kind: "commercial_summary" };
  }

  if (/quais projetos est[aã]o atrasados|resumo dos projetos/i.test(lower)) {
    return { kind: "project_summary" };
  }

  if (/quais s[aã]o minhas prioridades|pend[eê]ncias/i.test(lower)) {
    return { kind: "pending_actions" };
  }

  return { kind: "command", command: parseCommand(rawText) };
}
