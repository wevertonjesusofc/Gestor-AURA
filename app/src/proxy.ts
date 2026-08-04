import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const session = await auth();
  const { pathname } = request.nextUrl;

  const isAuthPage = pathname === "/login" || pathname === "/cadastro";

  if (!session?.user && !isAuthPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (session?.user && isAuthPage) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/acoes/:path*",
    "/financeiro/:path*",
    "/contas/:path*",
    "/comercial/:path*",
    "/agenda/:path*",
    "/clientes/:path*",
    "/projetos/:path*",
    "/documentos/:path*",
    "/configuracoes/:path*",
    "/aura/:path*",
    "/login",
    "/cadastro",
  ],
};
