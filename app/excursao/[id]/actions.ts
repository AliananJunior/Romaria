"use server";

import { criarSupabaseServer } from "@/lib/supabase/server";
import { traduzirErroReserva } from "@/lib/reservas";
import { HOLD_TTL_MINUTOS } from "@/lib/holds";

export interface ResultadoHold {
  ok: boolean;
  reservaId?: string;
  erro?: string;
}

// Segura o assento chamando a RPC que faz o FOR UPDATE no banco. Toda a decisão de
// corrida acontece lá dentro — aqui a gente só repassa e traduz o erro pra humano.
export async function segurarAssentoAction(assentoId: string): Promise<ResultadoHold> {
  const supabase = await criarSupabaseServer();

  const { data, error } = await supabase.rpc("segurar_assento", {
    p_assento_id: assentoId,
    p_ttl: `${HOLD_TTL_MINUTOS} minutes`,
  });

  if (error) {
    return { ok: false, erro: traduzirErroReserva(error.code) };
  }
  return { ok: true, reservaId: data.id };
}
