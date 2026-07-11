import Link from "next/link";
import { criarSupabaseServer } from "@/lib/supabase/server";
import { formatarReais } from "@/lib/ledger";
import { Vazio, Erro } from "@/components/ui/estados";
import type { Excursao } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ExcursoesPage() {
  const supabase = await criarSupabaseServer();
  // RLS já filtra: sem admin, só vêm as 'aberta' e não arquivadas
  const { data, error } = await supabase
    .from("excursoes")
    .select("id, destino, data_saida, preco, valor_entrada, prazo_pagamento, status, arquivada_em")
    .order("data_saida", { ascending: true });

  if (error) {
    return <Erro mensagem="Não deu pra carregar as excursões." />;
  }

  const excursoes = (data ?? []) as Excursao[];
  if (excursoes.length === 0) {
    return <Vazio titulo="Nenhuma romaria por aqui ainda" dica="Assim que abrir uma nova viagem ela aparece aqui." />;
  }

  return (
    <section>
      <h1 className="mb-4 text-xl font-semibold text-mariano-700">Próximas romarias</h1>
      <ul className="grid gap-3 sm:grid-cols-2">
        {excursoes.map((ex) => (
          <li key={ex.id}>
            <Link
              href={`/excursao/${ex.id}`}
              className="block rounded-lg border border-mariano-100 bg-white p-4 transition hover:border-mariano-500"
            >
              <p className="font-semibold text-mariano-700">{ex.destino}</p>
              <p className="mt-1 text-sm text-mariano-500">
                {new Date(ex.data_saida).toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </p>
              <p className="mt-2 text-sm">
                <span className="text-mariano-500">Entrada </span>
                <span className="font-medium">{formatarReais(ex.valor_entrada)}</span>
                <span className="text-mariano-500"> · total {formatarReais(ex.preco)}</span>
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
