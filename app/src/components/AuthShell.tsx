import Link from "next/link";
import type { ReactNode } from "react";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="min-h-screen w-full flex items-center justify-center px-6 py-16 bg-background">
      <div className="w-full max-w-sm">
        <Link href="/" className="flex items-center gap-2 justify-center mb-10">
          <span className="w-2 h-2 rounded-full bg-green shadow-[0_0_12px_var(--green)]" />
          <span className="font-bold text-lg tracking-tight">Aura</span>
        </Link>

        <div className="rounded-2xl border border-line bg-surface p-8">
          <h1 className="text-xl font-bold tracking-tight mb-1.5">{title}</h1>
          <p className="text-sm text-foreground-dim mb-7">{subtitle}</p>
          {children}
        </div>

        <p className="text-center text-sm text-foreground-faint mt-6">{footer}</p>
      </div>
    </div>
  );
}
