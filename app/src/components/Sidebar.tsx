"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/app/actions/session";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "▢" },
  { href: "/acoes", label: "Ações", icon: "◎" },
  { href: "/financeiro", label: "Financeiro", icon: "$" },
  { href: "/contas", label: "Contas", icon: "◐" },
  { href: "/comercial", label: "Comercial", icon: "◔" },
  { href: "/agenda", label: "Agenda", icon: "▤" },
  { href: "/clientes", label: "Clientes", icon: "◍" },
  { href: "/projetos", label: "Projetos", icon: "◱" },
  { href: "/documentos", label: "Documentos", icon: "▦" },
  { href: "/configuracoes", label: "Meu gerente Aura", icon: "⚙" },
];

function NavLinks({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-1 flex-1">
      {NAV.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              active
                ? "bg-green-dim text-green"
                : "text-foreground-dim hover:text-foreground hover:bg-white/5"
            }`}
          >
            <span className="w-4 text-center text-[13px]">{item.icon}</span>
            {item.label}
          </Link>
        );
      })}

      <Link
        href="/aura"
        onClick={onNavigate}
        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold mt-2 transition-colors ${
          pathname.startsWith("/aura")
            ? "bg-green text-[#04180d]"
            : "border border-green/30 text-green hover:bg-green-dim"
        }`}
      >
        <span className="w-4 text-center text-[13px]">✎</span>
        Falar com Aura
      </Link>
    </nav>
  );
}

function AccountFooter({ companyName, userName }: { companyName: string; userName: string }) {
  return (
    <div className="border-t border-line pt-4 px-2">
      <p className="text-sm font-medium truncate">{companyName}</p>
      <p className="text-xs text-foreground-faint truncate mb-3">{userName}</p>
      <form action={signOutAction}>
        <button
          type="submit"
          className="text-xs font-medium text-foreground-faint hover:text-foreground transition-colors"
        >
          Sair
        </button>
      </form>
    </div>
  );
}

export function Sidebar({
  companyName,
  userName,
}: {
  companyName: string;
  userName: string;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-4 h-14 border-b border-line bg-surface">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green shadow-[0_0_10px_var(--green)]" />
          <span className="font-bold text-base tracking-tight">Aura</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menu"
          className="flex flex-col gap-1.5 p-2 -mr-2"
        >
          <span className="w-5 h-0.5 bg-foreground-dim rounded-full" />
          <span className="w-5 h-0.5 bg-foreground-dim rounded-full" />
          <span className="w-5 h-0.5 bg-foreground-dim rounded-full" />
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full flex flex-col border-r border-line bg-surface px-4 py-5">
            <div className="flex items-center justify-between px-2 mb-8">
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2"
              >
                <span className="w-2 h-2 rounded-full bg-green shadow-[0_0_10px_var(--green)]" />
                <span className="font-bold text-base tracking-tight">Aura</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Fechar menu"
                className="text-foreground-dim text-xl leading-none p-2 -mr-2"
              >
                ×
              </button>
            </div>
            <NavLinks pathname={pathname} onNavigate={() => setMobileOpen(false)} />
            <AccountFooter companyName={companyName} userName={userName} />
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-56 shrink-0 h-screen sticky top-0 flex-col border-r border-line bg-surface px-4 py-5">
        <Link href="/dashboard" className="flex items-center gap-2 px-2 mb-8">
          <span className="w-2 h-2 rounded-full bg-green shadow-[0_0_10px_var(--green)]" />
          <span className="font-bold text-base tracking-tight">Aura</span>
        </Link>
        <NavLinks pathname={pathname} />
        <AccountFooter companyName={companyName} userName={userName} />
      </aside>
    </>
  );
}
