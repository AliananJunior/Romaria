import Link from "next/link";
import { criarSupabaseServer } from "@/lib/supabase/server";
import { formatarReais } from "@/lib/ledger";
import { Erro, Vazio } from "@/components/ui/estados";
import { BotaoArquivar } from "@/components/admin/BotaoArquivar";
import type { Excursao } from "@/lib/types";

export const dynamic = "force-dynamic";

// TODO(paginação): quando a lista crescer, trocar por range()/busca. Por ora o
// admin tem poucas excursões ativas, então lista direto as não arquivadas.
export default async function AdminExcursoesPage() {
  const supabase = await criarSupabaseServer();
  const { data, error } = await supabase
    .from("excursoes")
    .select("id, destino, data_saida, preco, valor_entrada, prazo_pagamento, status, arquivada_em")
    .is("arquivada_em", null)
    .order("data_saida", { ascending: true });

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-mariano-700">Excursões</h1>
        <Link
          href="/admin/excursoes/nova"
          className="rounded-md bg-mariano-600 px-3 py-2 text-sm font-medium text-white hover:bg-mariano-700"
        >
          Nova excursão
        </Link>
      </div>

      {error ? (
        <Erro mensagem="Não deu pra carregar as excursões." />
      ) : (data ?? []).length === 0 ? (
        <Vazio titulo="Nenhuma excursão cadastrada" dica="Clique em “Nova excursão” pra começar." />
      ) : (
        <ul className="divide-y divide-mariano-100 rounded-lg border border-mariano-100 bg-white">
          {(data as Excursao[]).map((ex) => (
            <li key={ex.id} className="flex items-center justify-between gap-3 p-4">
              <div>
                <p className="font-medium text-mariano-700">{ex.destino}</p>
                <p className="text-xs text-mariano-500">
                  {new Date(ex.data_saida).toLocaleDateString("pt-BR")} ·{" "}
                  {formatarReais(ex.valor_entrada)} entrada · {ex.status}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <Link href={`/admin/excursoes/${ex.id}`} className="text-xs font-medium text-mariano-600 hover:underline">
                  Editar
                </Link>
                <BotaoArquivar id={ex.id} destino={ex.destino} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
