"use server";

import { redirect } from "next/navigation";
import { criarSupabaseServer } from "@/lib/supabase/server";
import { criarPreferenciaEntrada } from "@/lib/mercadopago";

// Cria a preferência da entrada no MP e joga o usuário pro checkout deles. A reserva
// é lida sob RLS: se não for do usuário logado, nem acha (maybeSingle vira null).
export async function pagarEntradaAction(reservaId: string) {
  const supabase = await criarSupabaseServer();

  const { data: reserva } = await supabase
    .from("reservas")
    .select("id, excursao_id, status, excursoes(destino, valor_entrada)")
    .eq("id", reservaId)
    .maybeSingle<{
      id: string;
      excursao_id: string;
      status: string;
      excursoes: { destino: string; valor_entrada: number };
    }>();

  if (!reserva) redirect("/minhas-reservas");
  // hold já venceu/foi confirmado: não faz sentido cobrar entrada de novo
  if (reserva.status !== "hold") redirect(`/checkout/${reservaId}?status=expirado`);

  const { initPoint } = await criarPreferenciaEntrada({
    reservaId: reserva.id,
    destino: reserva.excursoes.destino,
    valorEntrada: reserva.excursoes.valor_entrada,
  });

  redirect(initPoint);
}
