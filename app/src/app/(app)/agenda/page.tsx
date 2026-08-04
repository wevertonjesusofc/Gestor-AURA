import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { AgendaEventForm } from "./AgendaEventForm";
import { deleteAgendaEvent } from "./actions";

export default async function AgendaPage() {
  const session = await requireSession();
  const companyId = session.user.companyId;

  const events = await db.agendaEvent.findMany({
    where: { companyId },
    orderBy: { date: "asc" },
  });

  const now = new Date();

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Agenda</h1>
        <p className="text-sm text-foreground-dim mt-1">
          Gravações, reuniões e compromissos da sua empresa.
        </p>
      </div>

      <AgendaEventForm />

      <div className="rounded-xl border border-line bg-surface overflow-hidden">
        {events.length === 0 ? (
          <p className="text-sm text-foreground-faint p-5">
            Nenhum evento agendado ainda.
          </p>
        ) : (
          <ul>
            {events.map((ev) => {
              const isPast = ev.date < now;
              return (
                <li
                  key={ev.id}
                  className="flex items-center justify-between px-5 py-4 border-b border-line last:border-0"
                >
                  <div className={isPast ? "opacity-45" : ""}>
                    <p className="font-medium text-sm">{ev.title}</p>
                    {ev.notes && (
                      <p className="text-xs text-foreground-faint mt-0.5">
                        {ev.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-foreground-faint">
                      {ev.date.toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <form action={deleteAgendaEvent.bind(null, ev.id)}>
                      <button
                        type="submit"
                        className="text-xs text-foreground-faint hover:text-red-400"
                      >
                        Remover
                      </button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
