import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { DocumentForm } from "./DocumentForm";
import { DocumentStatusSelect } from "./DocumentStatusSelect";
import { deleteDocument } from "./actions";

const TYPE_LABELS: Record<string, string> = {
  contrato: "Contrato",
  nota_fiscal: "Nota fiscal",
  outro: "Outro",
};

export default async function DocumentosPage() {
  const session = await requireSession();
  const companyId = session.user.companyId;

  const [documents, clients, projects] = await Promise.all([
    db.document.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" },
      include: {
        client: { select: { name: true } },
        project: { select: { title: true } },
      },
    }),
    db.client.findMany({
      where: { companyId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    db.project.findMany({
      where: { companyId },
      orderBy: { title: "asc" },
      select: { id: true, title: true },
    }),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Documentos</h1>
        <p className="text-sm text-foreground-dim mt-1">
          Contratos, notas fiscais e outros documentos da sua empresa.
        </p>
      </div>

      <DocumentForm clients={clients} projects={projects} />

      <div className="rounded-xl border border-line bg-surface overflow-hidden">
        {documents.length === 0 ? (
          <p className="text-sm text-foreground-faint p-5">
            Nenhum documento cadastrado ainda.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-foreground-faint text-xs uppercase tracking-wide border-b border-line">
                <th className="px-5 py-3 font-medium">Documento</th>
                <th className="px-5 py-3 font-medium">Tipo</th>
                <th className="px-5 py-3 font-medium">Vínculo</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => (
                <tr key={doc.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3 font-medium">
                    {doc.title}
                    {doc.fileUrl && (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 text-xs text-green hover:underline font-normal"
                      >
                        Ver arquivo
                      </a>
                    )}
                  </td>
                  <td className="px-5 py-3 text-foreground-faint">
                    {TYPE_LABELS[doc.type] ?? doc.type}
                  </td>
                  <td className="px-5 py-3 text-foreground-faint">
                    {doc.client?.name || doc.project?.title || "—"}
                  </td>
                  <td className="px-5 py-3">
                    <DocumentStatusSelect id={doc.id} status={doc.status} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <form action={deleteDocument.bind(null, doc.id)}>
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
