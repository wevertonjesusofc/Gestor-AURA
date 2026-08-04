"use client";

import { useEffect, useState } from "react";

declare global {
  interface Window {
    fbAsyncInit?: () => void;
    FB?: {
      init: (params: { appId: string; xfbml?: boolean; version: string }) => void;
      login: (
        callback: (response: { authResponse?: { code?: string } }) => void,
        params: Record<string, unknown>
      ) => void;
    };
  }
}

type SignupSessionData = { phoneNumberId?: string; wabaId?: string };

const APP_ID = process.env.NEXT_PUBLIC_META_APP_ID;
const CONFIG_ID = process.env.NEXT_PUBLIC_WHATSAPP_CONFIG_ID;

// Botão real do Embedded Signup da Meta — não é decorativo. Só liga de
// verdade quando o App e o Configuration ID existirem (feitos uma vez no
// painel da Meta). Sem isso, mostra o que falta configurar.
export function EmbeddedSignupButton() {
  const configured = Boolean(APP_ID && CONFIG_ID);
  const [sdkReady, setSdkReady] = useState(false);
  const [status, setStatus] = useState<"idle" | "connecting" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [sessionData, setSessionData] = useState<SignupSessionData>({});

  useEffect(() => {
    if (!configured) return;

    function onMessage(event: MessageEvent) {
      if (event.origin !== "https://www.facebook.com") return;
      try {
        const data = JSON.parse(event.data);
        if (data?.type === "WA_EMBEDDED_SIGNUP" && data?.event === "FINISH") {
          setSessionData({
            phoneNumberId: data.data?.phone_number_id,
            wabaId: data.data?.waba_id,
          });
        }
      } catch {
        // mensagens que não são do fluxo do Embedded Signup — ignora
      }
    }
    window.addEventListener("message", onMessage);

    window.fbAsyncInit = () => {
      window.FB?.init({ appId: APP_ID!, version: "v21.0" });
      setSdkReady(true);
    };

    if (!document.getElementById("facebook-jssdk")) {
      const script = document.createElement("script");
      script.id = "facebook-jssdk";
      script.src = "https://connect.facebook.net/pt_BR/sdk.js";
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    } else if (window.FB) {
      // SDK já carregado por uma montagem anterior — confirma pronto no
      // próximo tick, sem chamar setState direto dentro do efeito.
      queueMicrotask(() => setSdkReady(true));
    }

    return () => window.removeEventListener("message", onMessage);
  }, [configured]);

  function startSignup() {
    if (!window.FB || !CONFIG_ID) return;
    setStatus("connecting");
    setError(null);

    window.FB.login(
      (response) => {
        const code = response.authResponse?.code;
        if (!code) {
          setStatus("error");
          setError("A conexão foi cancelada ou a permissão não foi concedida.");
          return;
        }
        finishConnection(code);
      },
      {
        config_id: CONFIG_ID,
        response_type: "code",
        override_default_response_type: true,
        extras: { sessionInfoVersion: "3" },
      }
    );
  }

  async function finishConnection(code: string) {
    try {
      const res = await fetch("/api/whatsapp/embedded-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, ...sessionData }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao conectar.");
      window.location.reload();
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Falha ao conectar.");
    }
  }

  if (!configured) {
    return (
      <div className="rounded-lg border border-dashed border-line p-4 text-xs text-foreground-faint leading-relaxed">
        <p className="font-medium text-foreground-dim mb-1">🟡 Configuração pendente</p>
        <p>
          Pra ativar o botão de conectar em um clique, crie um App em{" "}
          <span className="text-foreground-dim">developers.facebook.com/apps</span>, adicione o
          produto WhatsApp, configure o Embedded Signup e cole o App ID e o Configuration ID em{" "}
          <code className="text-foreground-dim">NEXT_PUBLIC_META_APP_ID</code> e{" "}
          <code className="text-foreground-dim">NEXT_PUBLIC_WHATSAPP_CONFIG_ID</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={startSignup}
        disabled={!sdkReady || status === "connecting"}
        className="self-start rounded-full bg-green text-[#04180d] font-semibold text-sm px-5 py-2.5 disabled:opacity-60"
      >
        {status === "connecting" ? "Conectando..." : "Conectar WhatsApp"}
      </button>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
