import Link from "next/link";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { ClientForm } from "./ClientForm";
import { ClientStatusSelect } from "./ClientStatusSelect";
import { deleteClient } from "./actions";

export default async function ClientesPage() {
  const session = await requireSession();
  const companyId = session.user.companyId;

  const clients = await db.client.findMany({
    where: { companyId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { projects: true } } },
  });

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Clientes</h1>
        <p className="text-sm text-foreground-dim mt-1">
          Todos os clientes da sua empresa.
        </p>
      </div>

      <ClientForm />

      <div className="rounded-xl border border-line bg-surface overflow-hidden">
        {clients.length === 0 ? (
          <p className="text-sm text-foreground-faint p-5">
            Nenhum cliente cadastrado ainda.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-foreground-faint text-xs uppercase tracking-wide border-b border-line">
                <th className="px-5 py-3 font-medium">Nome</th>
                <th className="px-5 py-3 font-medium">Contato</th>
                <th className="px-5 py-3 font-medium">Projetos</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => (
                <tr key={client.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3 font-medium">
                    <Link href={`/clientes/${client.id}`} className="hover:text-green">
                      {client.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-foreground-faint">
                    {client.email || client.phone || "—"}
                  </td>
                  <td className="px-5 py-3 text-foreground-faint">
                    {client._count.projects}
                  </td>
                  <td className="px-5 py-3">
                    <ClientStatusSelect id={client.id} status={client.status} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <form action={deleteClient.bind(null, client.id)}>
                      <button
                        type="submit"
                        className="text-xs text-foreground-faint hover:text-red-400"
                      >
                        Remover
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
