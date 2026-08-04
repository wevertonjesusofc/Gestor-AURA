import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  // Libera o acesso ao servidor de dev a partir de outros dispositivos na
  // mesma rede Wi-Fi (ex: celular) — sem isso o Next.js 16 bloqueia como
  // proteção contra requisições cross-origin.
  allowedDevOrigins: ["10.116.40.1"],
};

export default nextConfig;
