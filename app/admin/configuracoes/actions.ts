"use server";

import { revalidatePath } from "next/cache";
import { CAMPOS_CONFIG, gravarConfigLocal } from "@/lib/config-local";

export interface EstadoConfig {
  ok?: boolean;
  erro?: string;
}

// Escrever segredo em disco por um form web só faz sentido na SUA máquina (dev).
// Em produção isso seria um endpoint perigoso, então travamos — a não ser que
// você ligue explicitamente com ALLOW_CONFIG_UI=1 (self-host consciente).
function podeEscrever(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_CONFIG_UI === "1";
}

export async function salvarConfig(_prev: EstadoConfig, formData: FormData): Promise<EstadoConfig> {
  if (!podeEscrever()) {
    return { erro: "Configuração pela tela só em desenvolvimento. Use o .env / variáveis do host em produção." };
  }

  const novos: Record<string, string> = {};
  for (const { chave } of CAMPOS_CONFIG) {
    novos[chave] = (formData.get(chave) as string) ?? "";
  }

  try {
    gravarConfigLocal(novos);
  } catch (e) {
    console.error("salvarConfig", e);
    return { erro: "Não deu pra gravar o .env.local. Confira as permissões do arquivo." };
  }

  revalidatePath("/admin/configuracoes");
  return { ok: true };
}
