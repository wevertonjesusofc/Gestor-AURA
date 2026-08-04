const GRAPH_API_VERSION = process.env.WHATSAPP_API_VERSION || "v21.0";

// Baixar um áudio recebido é em 2 passos na Cloud API: primeiro pega a URL
// temporária do arquivo (expira rápido), depois baixa o binário com o mesmo
// token. Não persiste em disco — só usa em memória pra mandar pra transcrição.
export async function downloadWhatsAppMedia(
  mediaId: string,
  accessToken: string
): Promise<{ buffer: Buffer; mimeType: string }> {
  const metaRes = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${mediaId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!metaRes.ok) {
    throw new Error(`Falha ao obter metadados da mídia (${metaRes.status})`);
  }
  const meta = (await metaRes.json()) as { url?: string; mime_type?: string };
  if (!meta.url) {
    throw new Error("Mídia sem URL de download.");
  }

  const fileRes = await fetch(meta.url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!fileRes.ok) {
    throw new Error(`Falha ao baixar mídia (${fileRes.status})`);
  }

  const arrayBuffer = await fileRes.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    mimeType: meta.mime_type ?? "audio/ogg",
  };
}
