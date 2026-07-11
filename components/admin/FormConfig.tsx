"use client";

import { useActionState, useEffect } from "react";
import { salvarConfig, type EstadoConfig } from "@/app/admin/configuracoes/actions";
import { BotaoSubmit } from "@/components/ui/botao";
import { useToast } from "@/components/ui/toast";

export interface CampoView {
  chave: string;
  rotulo: string;
  segredo: boolean;
  dica: string;
  definido: boolean; // já tem valor salvo? (nunca mandamos o valor em si pro cliente)
}

// Tela de Configurações: grava os valores no .env.local (ignorado pelo git) via
// server action. Campos de segredo mostram só se já estão definidos — o valor
// nunca é renderizado no HTML. Em branco = mantém o que já está salvo.
export function FormConfig({ campos, podeEscrever }: { campos: CampoView[]; podeEscrever: boolean }) {
  const avisar = useToast();
  const [estado, acao] = useActionState<EstadoConfig, FormData>(salvarConfig, {});

  useEffect(() => {
    if (estado.erro) avisar(estado.erro, "erro");
    if (estado.ok) avisar("Salvo no .env.local. Reinicie o pnpm dev pra aplicar.", "ok");
  }, [estado, avisar]);

  return (
    <form action={acao} className="space-y-4">
      {campos.map((c) => (
        <label key={c.chave} className="block">
          <span className="mb-1 flex items-center gap-2 text-sm font-medium text-mariano-700">
            {c.rotulo}
            {c.definido && (
              <span className="rounded-full bg-mariano-100 px-2 py-0.5 text-xs font-normal text-mariano-600">
                definido
              </span>
            )}
          </span>
          <input
            name={c.chave}
            type={c.segredo ? "password" : "text"}
            autoComplete="off"
            disabled={!podeEscrever}
            placeholder={c.definido ? "•••••••• (deixe em branco pra manter)" : c.dica}
            className="w-full rounded-md border border-mariano-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-mariano-500 disabled:bg-mariano-50"
          />
          <span className="mt-1 block text-xs text-mariano-500">{c.dica}</span>
        </label>
      ))}

      {podeEscrever ? (
        <BotaoSubmit enviando="Salvando...">Salvar configurações</BotaoSubmit>
      ) : (
        <p className="rounded-md border border-dourado-400 bg-dourado-50 px-3 py-2 text-sm text-mariano-700">
          Edição pela tela desativada fora de desenvolvimento. Em produção, defina as
          variáveis no host (ex.: Vercel → Environment Variables).
        </p>
      )}
    </form>
  );
}
