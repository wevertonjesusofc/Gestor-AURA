// A Cloud API da Meta manda o número do remetente só com dígitos, sem "+"
// (ex: "5511999999999"). Normalizamos pra esse mesmo formato em todo lugar,
// pra nunca comparar números em formatos diferentes.
export function normalizePhoneNumber(raw: string): string {
  return raw.replace(/\D/g, "").replace(/^0+/, "");
}
