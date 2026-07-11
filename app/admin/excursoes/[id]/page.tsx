import { notFound } from "next/navigation";
import { criarSupabaseServer } from "@/lib/supabase/server";
import { FormExcursao } from "@/components/admin/FormExcursao";
import type { Excursao } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function EditarExcursaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await criarSupabaseServer();
  const { data } = await supabase
    .from("excursoes")
    .select("id, destino, data_saida, preco, valor_entrada, prazo_pagamento, status, arquivada_em")
    .eq("id", id)
    .maybeSingle<Excursao>();

  if (!data) notFound();

  return (
    <section className="mx-auto max-w-lg space-y-4">
      <h1 className="text-xl font-semibold text-mariano-700">Editar excursão</h1>
      <FormExcursao excursao={data} />
    </section>
  );
}
