import Link from "next/link";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { formatBRL } from "@/components/StatCard";
import { ProjectForm } from "./ProjectForm";
import { ProjectStatusSelect } from "./ProjectStatusSelect";
import { deleteProject } from "./actions";

export default async function ProjetosPage() {
  const session = await requireSession();
  const companyId = session.user.companyId;

  const [projects, clients] = await Promise.all([
    db.project.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" },
      include: { client: { select: { name: true } } },
    }),
    db.client.findMany({
      where: { companyId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Projetos</h1>
        <p className="text-sm text-foreground-dim mt-1">
          Acompanhe cada projeto da sua empresa.
        </p>
      </div>

      <ProjectForm clients={clients} />

      <div className="rounded-xl border border-line bg-surface overflow-hidden">
        {projects.length === 0 ? (
          <p className="text-sm text-foreground-faint p-5">
            Nenhum projeto cadastrado ainda.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-foreground-faint text-xs uppercase tracking-wide border-b border-line">
                <th className="px-5 py-3 font-medium">Projeto</th>
                <th className="px-5 py-3 font-medium">Cliente</th>
                <th className="px-5 py-3 font-medium">Valor</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3 font-medium">
                    <Link href={`/projetos/${project.id}`} className="hover:text-green">
                      {project.title}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-foreground-faint">
                    {project.client?.name ?? "—"}
                  </td>
                  <td className="px-5 py-3 text-foreground-faint">
                    {project.value != null ? formatBRL(project.value) : "—"}
                  </td>
                  <td className="px-5 py-3">
                    <ProjectStatusSelect id={project.id} status={project.status} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <form action={deleteProject.bind(null, project.id)}>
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
