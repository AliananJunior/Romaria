import Link from "next/link";
import { notFound } from "next/navigation";
import { criarSupabaseServer } from "@/lib/supabase/server";
import { formatarReais } from "@/lib/ledger";
import { MapaAssentos } from "@/components/mapa-assentos/MapaAssentos";
import { Erro, Vazio } from "@/components/ui/estados";
import type { Assento, EstadoAssento, Excursao, Onibus } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ExcursaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await criarSupabaseServer();

  const { data: excursao } = await supabase
    .from("excursoes")
    .select("id, destino, data_saida, preco, valor_entrada, prazo_pagamento, status, arquivada_em")
    .eq("id", id)
    .maybeSingle<Excursao>();

  if (!excursao) notFound();

  // MVP: pega o primeiro ônibus da excursão. TODO: seletor quando tiver mais de um.
  const { data: onibus } = await supabase
    .from("onibus")
    .select("id, excursao_id, nome, seat_map")
    .eq("excursao_id", id)
    .is("arquivado_em", null)
    .order("criado_em", { ascending: true })
    .limit(1)
    .maybeSingle<Onibus>();

  if (!onibus) {
    return <Vazio titulo="Essa romaria ainda não tem ônibus configurado" dica="Volte em breve." />;
  }

  const [{ data: assentos, error: erroAssentos }, { data: ocupacao }] = await Promise.all([
    supabase.from("assentos").select("id, onibus_id, codigo").eq("onibus_id", onibus.id),
    // função definer: ocupação sem vazar de quem é o assento alheio
    supabase.rpc("disponibilidade_excursao", { p_excursao_id: id }),
  ]);

  if (erroAssentos) return <Erro mensagem="Não deu pra carregar o mapa de assentos." />;

  // cruza assento -> ocupação pra montar o estado por código que o mapa consome
  const ocupadoPorAssento = new Map<string, boolean>(
    (ocupacao ?? []).map((o: { assento_id: string; e_meu: boolean }) => [o.assento_id, o.e_meu]),
  );
  const estadoPorCodigo: Record<string, EstadoAssento> = {};
  for (const a of (assentos ?? []) as Assento[]) {
    if (!ocupadoPorAssento.has(a.id)) {
      estadoPorCodigo[a.codigo] = "livre";
    } else {
      estadoPorCodigo[a.codigo] = ocupadoPorAssento.get(a.id) ? "selecionado" : "reservado";
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h1 className="inline-block text-xl font-semibold text-mariano-700 filete-dourado">
          {excursao.destino}
        </h1>
        <p className="mt-2 text-sm text-mariano-500">
          Saída {new Date(excursao.data_saida).toLocaleDateString("pt-BR")} · entrada{" "}
          <strong>{formatarReais(excursao.valor_entrada)}</strong> · total{" "}
          {formatarReais(excursao.preco)}
        </p>
        <p className="mt-1 text-xs text-mariano-400">
          Escolha um lugar livre — ele fica reservado pra você enquanto paga a entrada.
        </p>
      </div>

      <MapaAssentos
        seatMap={onibus.seat_map}
        assentos={(assentos ?? []) as Assento[]}
        estadoPorCodigo={estadoPorCodigo}
      />

      <p className="text-center text-xs text-mariano-400">
        <Link href="/minhas-reservas" className="underline hover:text-mariano-600">
          Ver minhas reservas
        </Link>
      </p>
    </section>
  );
}
