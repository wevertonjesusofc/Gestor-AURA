import Link from "next/link";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";

export default async function ConfiguracoesPage() {
  const session = await requireSession();

  const company = await db.company.findUnique({
    where: { id: session.user.companyId },
    select: { whatsappConnected: true },
  });

  const llmConfigured = Boolean(process.env.ANTHROPIC_API_KEY);
  const whatsappConnected = company?.whatsappConnected ?? false;

  return (
    <div className="flex flex-col gap-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Meu gerente Aura</h1>
        <p className="text-sm text-foreground-dim mt-1">
          Integrações da sua empresa com o Aura.
        </p>
      </div>

      <Link
        href="/configuracoes/whatsapp"
        className="rounded-xl border border-line bg-surface p-5 flex items-center justify-between hover:border-green/30 transition-colors"
      >
        <div>
          <h2 className="font-semibold text-sm">WhatsApp Business</h2>
          <p className="text-xs text-foreground-faint mt-1">
            Converse com a Aura direto pelo WhatsApp — texto ou áudio — e
            receba o relatório semanal automático.
          </p>
        </div>
        <span className="text-xs font-medium text-foreground-faint whitespace-nowrap ml-4">
          {whatsappConnected ? "🟢 Conectado" : "🟡 Configurar"} →
        </span>
      </Link>

      <div className="rounded-xl border border-line bg-surface p-5 flex flex-col gap-3">
        <div>
          <h2 className="font-semibold text-sm">Motor de IA da Aura</h2>
          <p className="text-xs text-foreground-faint mt-1">
            Hoje a Aura entende comandos por um motor de regras de texto.
            Quando um modelo de linguagem estiver configurado pela plataforma,
            ela passa a entender frases livres, sem depender de padrões fixos.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              llmConfigured ? "bg-green shadow-[0_0_8px_var(--green)]" : "bg-white/20"
            }`}
          />
          <span className="text-sm font-medium">
            {llmConfigured ? "IA avançada ativa" : "Motor de regras (padrão)"}
          </span>
        </div>
      </div>
    </div>
  );
}
