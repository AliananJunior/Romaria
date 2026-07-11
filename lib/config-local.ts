import "server-only";

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

// Grava a config local em .env.local — que o Next carrega POR CIMA do .env e que o
// .gitignore já ignora (.env*.local). Assim a tela de Configurações persiste os
// segredos num arquivo local, nunca no código nem em nada versionado.
//
// Importante: variáveis de ambiente são lidas quando o processo sobe. Alterar aqui
// só vale de verdade depois de REINICIAR o `pnpm dev`. A UI avisa isso.

const CAMINHO_ENV_LOCAL = join(process.cwd(), ".env.local");

export interface CampoConfig {
  chave: string;
  rotulo: string;
  segredo: boolean;
  dica: string;
}

// Espelha as chaves do .env.example. Mantém a UI e o .env falando a mesma língua.
export const CAMPOS_CONFIG: CampoConfig[] = [
  { chave: "NEXT_PUBLIC_SUPABASE_URL", rotulo: "Supabase URL", segredo: false, dica: "URL do projeto (Project Settings → API)." },
  { chave: "NEXT_PUBLIC_SUPABASE_ANON_KEY", rotulo: "Supabase anon key", segredo: true, dica: "Chave pública/anon — respeita o RLS." },
  { chave: "SUPABASE_SERVICE_ROLE_KEY", rotulo: "Supabase service role", segredo: true, dica: "IGNORA o RLS. Só server-side. Nunca exponha." },
  { chave: "MERCADO_PAGO_ACCESS_TOKEN", rotulo: "Mercado Pago access token", segredo: true, dica: "Token do vendedor (server-side)." },
  { chave: "MERCADO_PAGO_WEBHOOK_SECRET", rotulo: "Mercado Pago webhook secret", segredo: true, dica: "Valida a assinatura x-signature do webhook." },
  { chave: "NEXT_PUBLIC_SITE_URL", rotulo: "Site URL", segredo: false, dica: "Base do site (ex.: http://localhost:3000)." },
];

function parseEnv(texto: string): Record<string, string> {
  const mapa: Record<string, string> = {};
  for (const linhaBruta of texto.split(/\r?\n/)) {
    const linha = linhaBruta.trim();
    if (!linha || linha.startsWith("#")) continue;
    const eq = linha.indexOf("=");
    if (eq === -1) continue;
    const chave = linha.slice(0, eq).trim();
    let valor = linha.slice(eq + 1).trim();
    if (valor.startsWith('"') && valor.endsWith('"')) {
      valor = valor.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    }
    mapa[chave] = valor;
  }
  return mapa;
}

// Lê o .env.local atual. Só o servidor chama isso; o valor NUNCA deve ir pro cliente.
export function lerConfigLocal(): Record<string, string> {
  if (!existsSync(CAMINHO_ENV_LOCAL)) return {};
  return parseEnv(readFileSync(CAMINHO_ENV_LOCAL, "utf8"));
}

// Devolve só quais chaves já estão definidas (em .env.local OU no ambiente do
// processo) — é isso que a UI pode mostrar sem vazar o segredo em si.
export function statusConfig(): Record<string, boolean> {
  const local = lerConfigLocal();
  const status: Record<string, boolean> = {};
  for (const { chave } of CAMPOS_CONFIG) {
    status[chave] = Boolean(local[chave] || process.env[chave]);
  }
  return status;
}

function formatarLinha(chave: string, valor: string): string {
  const precisaAspas = /[\s#"'$]/.test(valor);
  if (!precisaAspas) return `${chave}=${valor}`;
  const escapado = valor.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `${chave}="${escapado}"`;
}

// Faz merge dos valores novos com o que já existe e regrava o .env.local inteiro.
// Campo vindo vazio = mantém o valor atual (não apaga sem querer).
export function gravarConfigLocal(novos: Record<string, string>): void {
  const atual = lerConfigLocal();
  const final: Record<string, string> = { ...atual };
  for (const { chave } of CAMPOS_CONFIG) {
    const v = (novos[chave] ?? "").trim();
    if (v !== "") final[chave] = v;
  }

  const cabecalho = [
    "# Gerado pela tela de Configurações — valores locais, NÃO versionar.",
    "# .env.local sobrepõe o .env. Reinicie o `pnpm dev` pra aplicar.",
    "",
  ];
  const corpo = CAMPOS_CONFIG
    .filter(({ chave }) => final[chave] !== undefined && final[chave] !== "")
    .map(({ chave }) => formatarLinha(chave, final[chave]));

  writeFileSync(CAMINHO_ENV_LOCAL, cabecalho.concat(corpo).join("\n") + "\n", "utf8");
}
