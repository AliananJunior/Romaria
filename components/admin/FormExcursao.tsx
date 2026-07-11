"use client";

import { useActionState, useEffect } from "react";
import { salvarExcursao, type EstadoForm } from "@/app/admin/excursoes/actions";
import { BotaoSubmit } from "@/components/ui/botao";
import { useToast } from "@/components/ui/toast";
import type { Excursao } from "@/lib/types";

// Form de criar/editar. Um só componente pros dois casos — se vier `excursao`,
// é edição (manda o id escondido); senão, criação.
export function FormExcursao({ excursao }: { excursao?: Excursao }) {
  const avisar = useToast();
  const [estado, acao] = useActionState<EstadoForm, FormData>(salvarExcursao, {});

  useEffect(() => {
    if (estado.erro) avisar(estado.erro, "erro");
  }, [estado, avisar]);

  const invalido = (campo: string) => estado.campo === campo;

  return (
    <form action={acao} className="space-y-4">
      {excursao && <input type="hidden" name="id" value={excursao.id} />}

      <Campo rotulo="Destino" invalido={invalido("destino")}>
        <input
          name="destino"
          defaultValue={excursao?.destino}
          className={entrada(invalido("destino"))}
          placeholder="Ex.: Aparecida do Norte"
        />
      </Campo>

      <div className="grid grid-cols-2 gap-4">
        <Campo rotulo="Preço total (R$)" invalido={invalido("preco")}>
          <input
            name="preco"
            type="number"
            step="0.01"
            min="0"
            defaultValue={excursao?.preco}
            className={entrada(invalido("preco"))}
          />
        </Campo>
        <Campo rotulo="Entrada (R$)" invalido={invalido("valorEntrada")}>
          <input
            name="valorEntrada"
            type="number"
            step="0.01"
            min="0"
            defaultValue={excursao?.valor_entrada}
            className={entrada(invalido("valorEntrada"))}
          />
        </Campo>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Campo rotulo="Data de saída" invalido={invalido("dataSaida")}>
          <input
            name="dataSaida"
            type="datetime-local"
            defaultValue={excursao?.data_saida?.slice(0, 16)}
            className={entrada(invalido("dataSaida"))}
          />
        </Campo>
        <Campo rotulo="Prazo de pagamento" invalido={invalido("prazo")}>
          <input
            name="prazo"
            type="date"
            defaultValue={excursao?.prazo_pagamento}
            className={entrada(invalido("prazo"))}
          />
        </Campo>
      </div>

      <Campo rotulo="Situação">
        <select name="status" defaultValue={excursao?.status ?? "rascunho"} className={entrada(false)}>
          <option value="rascunho">Rascunho (não aparece pro público)</option>
          <option value="aberta">Aberta (vendendo)</option>
          <option value="encerrada">Encerrada</option>
        </select>
      </Campo>

      <BotaoSubmit enviando="Salvando...">Salvar excursão</BotaoSubmit>
    </form>
  );
}

function Campo({
  rotulo,
  invalido,
  children,
}: {
  rotulo: string;
  invalido?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-mariano-700">{rotulo}</span>
      {children}
      {invalido && <span className="mt-1 block text-xs text-red-600">Confira esse campo.</span>}
    </label>
  );
}

function entrada(invalido: boolean) {
  return (
    "w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-mariano-500 " +
    (invalido ? "border-red-400" : "border-mariano-200")
  );
}
