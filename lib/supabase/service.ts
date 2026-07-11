import "server-only";

import { createClient } from "@supabase/supabase-js";

// client com service role: IGNORA RLS. Só pra webhook e rotinas de servidor que
// precisam escrever pagamento/confirmar reserva. NUNCA importar isso em client
// component — o "server-only" acima explode o build se alguém tentar.
export function criarSupabaseService() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
