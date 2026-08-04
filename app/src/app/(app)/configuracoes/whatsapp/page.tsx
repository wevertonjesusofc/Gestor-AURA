import Link from "next/link";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { EmbeddedSignupButton } from "@/components/whatsapp/EmbeddedSignupButton";
import { ManualConnectForm } from "./ManualConnectForm";
import { WeeklyReportForm } from "./WeeklyReportForm";
import { TestConnectionButton } from "./TestConnectionButton";
import { disconnectWhatsapp } from "./actions";

export default async function WhatsappSettingsPage() {
  const session = await requireSession();

  const company = await db.company.findUnique({
    where: { id: session.user.companyId },
    select: {
      whatsappConnected: true,
      whatsappPhoneId: true,
      whatsappBusinessAccountId: true,
      whatsappConnectedAt: true,
      whatsappLastMessageAt: true,
      weeklyReportEnabled: true,
      weeklyReportDay: true,
      weeklyReportHour: true,
      weeklyReportFormat: true,
      weeklyReportRecipient: true,
    },
  });

  const connected = company?.whatsappConnected ?? false;
  const status = connected ? "🟢 Conectado" : "🟡 Configuração pendente";

  return (
    <div className="flex flex-col gap-8 max-w-2xl">
      <div>
        <Link
          href="/configuracoes"
          className="text-xs text-foreground-faint hover:text-foreground"
        >
          ← Meu gerente Aura
        </Link>
        <h1 className="text-2xl font-bold tracking-tight mt-1">WhatsApp Business</h1>
        <p className="text-sm text-foreground-dim mt-1">
          Conecte o número da sua empresa pra falar com a Aura direto pelo WhatsApp — texto ou
          áudio.
        </p>
      </div>

      <div className="rounded-xl border border-line bg-surface p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">{status}</span>
          {connected && (
            <form action={disconnectWhatsapp}>
              <button
                type="submit"
                className="text-xs text-foreground-faint hover:text-red-400"
              >
                Desconectar
              </button>
            </form>
          )}
        </div>

        {connected ? (
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-foreground-faint uppercase tracking-wide mb-1">
                Número conectado
              </p>
              <p className="font-mono text-xs">{company?.whatsappPhoneId}</p>
            </div>
            <div>
              <p className="text-xs text-foreground-faint uppercase tracking-wide mb-1">
                Última mensagem
              </p>
              <p>
                {company?.whatsappLastMessageAt
                  ? company.whatsappLastMessageAt.toLocaleString("pt-BR")
                  : "Ainda nenhuma"}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <EmbeddedSignupButton />
            <details className="text-xs text-foreground-faint">
              <summary className="cursor-pointer hover:text-foreground-dim">
                Já tenho um token gerado manualmente
              </summary>
              <div className="mt-3">
                <ManualConnectForm />
              </div>
            </details>
          </div>
        )}
      </div>

      {connected && (
        <>
          <div className="rounded-xl border border-line bg-surface p-5 flex flex-col gap-3">
            <div>
              <h2 className="font-semibold text-sm">Relatório semanal</h2>
              <p className="text-xs text-foreground-faint mt-1">
                A Aura manda um resumo automático da semana pra esse número, no dia e horário
                escolhidos.
              </p>
            </div>
            <WeeklyReportForm
              enabled={company?.weeklyReportEnabled ?? false}
              day={company?.weeklyReportDay ?? null}
              hour={company?.weeklyReportHour ?? null}
              format={company?.weeklyReportFormat ?? "texto"}
              recipient={company?.weeklyReportRecipient ?? null}
            />
          </div>

          <div className="rounded-xl border border-line bg-surface p-5 flex flex-col gap-3">
            <div>
              <h2 className="font-semibold text-sm">Testar conexão</h2>
              <p className="text-xs text-foreground-faint mt-1">
                Manda uma mensagem de teste pro número configurado em Relatório semanal.
              </p>
            </div>
            <TestConnectionButton />
          </div>
        </>
      )}
    </div>
  );
}
