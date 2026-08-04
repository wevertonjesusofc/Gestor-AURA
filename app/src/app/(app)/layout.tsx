import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/Sidebar";
import { CommandPalette } from "@/components/CommandPalette";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();

  const company = await db.company.findUnique({
    where: { id: session.user.companyId },
    select: { name: true },
  });

  return (
    <div className="md:flex min-h-screen bg-background">
      <Sidebar
        companyName={company?.name ?? "Sua empresa"}
        userName={session.user.name ?? session.user.email ?? ""}
      />
      <main className="flex-1 px-4 md:px-8 py-8 pt-20 md:pt-8 max-w-6xl">
        <CommandPalette />
        {children}
      </main>
    </div>
  );
}
