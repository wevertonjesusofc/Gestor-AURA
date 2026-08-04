import { db } from "@/lib/db";

// Único ponto de entrada pra resolver qual empresa é dona de um número. O
// webhook não tem sessão de login — isso é o que garante isolamento
// multi-tenant nesse caminho: toda consulta depois disso usa companyId, não
// o número de telefone.
export async function getCompanyByPhoneNumberId(phoneNumberId: string) {
  return db.company.findUnique({
    where: { whatsappPhoneId: phoneNumberId },
  });
}
