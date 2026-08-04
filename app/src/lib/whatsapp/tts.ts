export interface TextToSpeechProvider {
  generateSpeech(text: string): Promise<Buffer>;
}

// Sem implementação obrigatória nesta fase (spec Fase 10 §23) — se
// TTS_PROVIDER/TTS_API_KEY não estiverem configurados, o relatório sai só em
// texto, sem quebrar nada.
export function getConfiguredTTSProvider(): TextToSpeechProvider | null {
  const provider = process.env.TTS_PROVIDER;
  const apiKey = process.env.TTS_API_KEY;
  if (!provider || !apiKey) return null;
  // Nenhum provedor de TTS implementado ainda — quando um for adicionado,
  // ele entra aqui como mais um `if (provider === "...")`.
  return null;
}
