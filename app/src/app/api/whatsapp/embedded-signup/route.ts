import { NextResponse } from "next/server";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";

const GRAPH_API_VERSION = process.env.WHATSAPP_API_VERSION || "v21.0";

// Recebe o `code` que o Embedded Signup devolveu no navegador, troca por um
// token de acesso real e salva a conexão na empresa. Precisa de sessão
// logada — diferente do webhook, aqui quem chama é o próprio usuário
// autenticado no painel, não a Meta.
export async function POST(request: Request) {
  const session = await requireSession();

  const appId = process.env.NEXT_PUBLIC_META_APP_ID;
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  if (!appId || !appSecret) {
    return NextResponse.json(
      { error: "Integração do WhatsApp não configurada no servidor." },
      { status: 500 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    code?: string;
    phoneNumberId?: string;
    wabaId?: string;
  } | null;

  if (!body?.code || !body.phoneNumberId) {
    return NextResponse.json(
      { error: "Dados incompletos vindos do Embedded Signup." },
      { status: 400 }
    );
  }

  const tokenRes = await fetch(
    `https://graph.facebook.com/${GRAPH_API_VERSION}/oauth/access_token?client_id=${appId}&client_secret=${appSecret}&code=${body.code}`
  );
  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    error?: { message?: string };
  };

  if (!tokenRes.ok || !tokenData.access_token) {
    return NextResponse.json(
      { error: tokenData.error?.message || "Falha ao trocar o código por um token de acesso." },
      { status: 502 }
    );
  }

  const accessToken = tokenData.access_token;

  const existing = await db.company.findUnique({
    where: { whatsappPhoneId: body.phoneNumberId },
  });
  if (existing && existing.id !== session.user.companyId) {
    return NextResponse.json(
      { error: "Esse número de WhatsApp já está conectado a outra conta." },
      { status: 409 }
    );
  }

  if (body.wabaId) {
    // Assina o App pros eventos de webhook dessa WABA. Se isso falhar, a
    // conexão mesmo assim é salva — pode ser refeita depois sem perder o
    // token já obtido.
    await fetch(
      `https://graph.facebook.com/${GRAPH_API_VERSION}/${body.wabaId}/subscribed_apps`,
      { method: "POST", headers: { Authorization: `Bearer ${accessToken}` } }
    ).catch(() => null);
  }

  await db.company.update({
    where: { id: session.user.companyId },
    data: {
      whatsappPhoneId: body.phoneNumberId,
      whatsappAccessToken: accessToken,
      whatsappBusinessAccountId: body.wabaId || null,
      whatsappConnected: true,
      whatsappConnectedAt: new Date(),
    },
  });

  return NextResponse.json({ success: true });
}
