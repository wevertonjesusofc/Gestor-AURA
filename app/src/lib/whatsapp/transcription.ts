export interface TranscriptionProvider {
  transcribe(audio: { buffer: Buffer; mimeType: string }): Promise<string>;
}

// Whisper via API da OpenAI. Trocar de provedor no futuro = escrever outra
// classe que implemente TranscriptionProvider — nada mais no resto do
// código precisa mudar.
export class OpenAITranscriptionProvider implements TranscriptionProvider {
  constructor(private readonly apiKey: string) {}

  async transcribe(audio: { buffer: Buffer; mimeType: string }): Promise<string> {
    const ext = audio.mimeType.includes("ogg") ? "ogg" : audio.mimeType.split("/")[1] || "ogg";
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(audio.buffer)], { type: audio.mimeType }), `audio.${ext}`);
    form.append("model", "whisper-1");

    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}` },
      body: form,
    });

    if (!res.ok) {
      throw new Error(`Transcrição falhou (${res.status})`);
    }

    const data = (await res.json()) as { text?: string };
    if (!data.text) throw new Error("Transcrição vazia.");
    return data.text;
  }
}

// Se não tiver TRANSCRIPTION_PROVIDER/OPENAI_API_KEY configurado, o webhook
// não deve quebrar — só avisa que a transcrição ainda não está disponível.
export function getConfiguredTranscriptionProvider(): TranscriptionProvider | null {
  const provider = process.env.TRANSCRIPTION_PROVIDER || "openai";
  const apiKey = process.env.OPENAI_API_KEY;
  if (provider === "openai" && apiKey) {
    return new OpenAITranscriptionProvider(apiKey);
  }
  return null;
}
