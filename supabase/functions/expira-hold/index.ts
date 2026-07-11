// ============================================================================
//  Expira-hold — Edge Function agendada (Deno)
//
//  Roda de tempos em tempos e devolve pro estoque os assentos de quem segurou o
//  lugar mas não pagou a entrada dentro do TTL. A conta pesada tá na RPC
//  expira_holds() (um UPDATE só, indexado); aqui é só o gatilho agendado.
//
//  Agendamento: ver supabase/config.toml (schedule "*/2 * * * *").
// ============================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

Deno.serve(async () => {
  const { data, error } = await supabase.rpc("expira_holds");
  if (error) {
    console.error("expira_holds falhou", error);
    return new Response(JSON.stringify({ ok: false }), { status: 500 });
  }
  return new Response(JSON.stringify({ ok: true, liberados: data }), {
    headers: { "content-type": "application/json" },
  });
});
