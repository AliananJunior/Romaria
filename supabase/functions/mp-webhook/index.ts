// ============================================================================
//  Webhook do Mercado Pago — Edge Function (Deno)
//
//  O MP pode disparar o MESMO evento várias vezes (retries, reenvio manual). A
//  idempotência de verdade mora no banco: confirmar_pagamento faz ON CONFLICT no
//  mp_payment_id. Aqui a gente só: valida a assinatura, busca o pagamento real na
//  API do MP (nunca confia no corpo cru da notificação) e repassa pra RPC.
// ============================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const MP_TOKEN = Deno.env.get("MERCADO_PAGO_ACCESS_TOKEN")!;
const MP_WEBHOOK_SECRET = Deno.env.get("MERCADO_PAGO_WEBHOOK_SECRET")!;

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

// Confere o x-signature do MP: HMAC-SHA256 sobre "id:...;request-id:...;ts:...;".
// Se não bater, é notificação forjada — a gente ignora. Sem isso, qualquer um
// chamando essa URL conseguiria confirmar reserva de graça.
async function assinaturaValida(req: Request, dataId: string): Promise<boolean> {
  const signature = req.headers.get("x-signature");
  const requestId = req.headers.get("x-request-id");
  if (!signature || !requestId) return false;

  const partes = Object.fromEntries(
    signature.split(",").map((p) => p.split("=").map((s) => s.trim())),
  );
  const ts = partes["ts"];
  const v1 = partes["v1"];
  if (!ts || !v1) return false;

  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(MP_WEBHOOK_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const assinado = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(manifest));
  const esperado = [...new Uint8Array(assinado)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return esperado === v1;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("método não permitido", { status: 405 });

  const body = await req.json().catch(() => null);
  // MP manda o id do pagamento em data.id (ou na query, dependendo do evento)
  const paymentId = body?.data?.id ?? new URL(req.url).searchParams.get("data.id");
  if (!paymentId) return new Response("sem payment id", { status: 400 });

  if (!(await assinaturaValida(req, String(paymentId)))) {
    return new Response("assinatura inválida", { status: 401 });
  }

  // só nos interessa evento de pagamento
  const topic = body?.type ?? new URL(req.url).searchParams.get("type");
  if (topic && topic !== "payment") return new Response("ok", { status: 200 });

  // busca o pagamento DE VERDADE na API do MP — o corpo da notificação não traz valor/status
  const resp = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { Authorization: `Bearer ${MP_TOKEN}` },
  });
  if (!resp.ok) return new Response("falha ao consultar pagamento", { status: 502 });
  const pagamento = await resp.json();

  const reservaId = pagamento.external_reference as string | undefined;
  if (!reservaId) return new Response("pagamento sem reserva", { status: 200 });

  // só aprovado vira lançamento no ledger; pendente/rejeitado a gente ignora
  if (pagamento.status !== "approved") {
    return new Response("ok", { status: 200 });
  }

  // TODO: distinguir entrada x saldo. Hoje o Checkout Pro só cobra a entrada, então
  // todo aprovado é 'entrada'. Quando abrir o pagamento do saldo, mandar o tipo na
  // metadata da preferência e ler aqui.
  const { error } = await supabase.rpc("confirmar_pagamento", {
    p_reserva_id: reservaId,
    p_tipo: "entrada",
    p_valor: pagamento.transaction_amount,
    p_mp_payment_id: String(paymentId),
    p_mp_status: pagamento.status,
  });

  if (error) {
    console.error("confirmar_pagamento falhou", error);
    // devolve 500 pro MP tentar de novo — e a idempotência garante que reprocessar não duplica
    return new Response("erro ao confirmar", { status: 500 });
  }

  return new Response("ok", { status: 200 });
});
