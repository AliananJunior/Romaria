"use client";

import { arquivarExcursao } from "@/app/admin/excursoes/actions";

// Arquivar SEMPRE pede confirmação — é destrutivo do ponto de vista do usuário
// (some da lista). O window.confirm resolve sem montar modal pra isso.
export function BotaoArquivar({ id, destino }: { id: string; destino: string }) {
  return (
    <form
      action={arquivarExcursao}
      onSubmit={(e) => {
        if (!confirm(`Arquivar a excursão "${destino}"? Ela some da lista, mas o histórico fica.`)) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="text-xs font-medium text-red-600 hover:underline">
        Arquivar
      </button>
    </form>
  );
}
