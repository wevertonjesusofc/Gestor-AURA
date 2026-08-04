import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { SignupForm } from "@/components/SignupForm";

export default function CadastroPage() {
  return (
    <AuthShell
      title="Crie sua conta"
      subtitle="Comece a usar o Aura na sua empresa agora."
      footer={
        <>
          Já tem conta?{" "}
          <Link href="/login" className="text-green font-medium">
            Entrar
          </Link>
        </>
      }
    >
      <SignupForm />
    </AuthShell>
  );
}
