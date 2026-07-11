import "server-only";

import { MercadoPagoConfig, Preference } from "mercadopago";

// Checkout Pro: a gente cria uma "preferência" e manda o cara pro MP pagar (Pix ou
// cartão). Dado de cartão nunca passa pelo nosso servidor — zero dor de cabeça com PCI.
const mp = new MercadoPagoConfig({
  accessToken: process.env.MERCADO_PAGO_ACCESS_TOKEN!,
});

interface DadosEntrada {
  reservaId: string;
  destino: string;
  valorEntrada: number;
}

// Cria a preferência de pagamento da ENTRADA e devolve a URL pra onde redirecionar.
// O external_reference carrega a reserva pra gente reconciliar no webhook.
export async function criarPreferenciaEntrada({
  reservaId,
  destino,
  valorEntrada,
}: DadosEntrada): Promise<{ initPoint: string; preferenceId: string }> {
  const site = process.env.NEXT_PUBLIC_SITE_URL!;
  const pref = await new Preference(mp).create({
    body: {
      items: [
        {
          id: reservaId,
          title: `Entrada — Romaria ${destino}`,
          quantity: 1,
          unit_price: valorEntrada,
          currency_id: "BRL",
        },
      ],
      // é POR AQUI que o webhook liga o pagamento à reserva certa
      external_reference: reservaId,
      back_urls: {
        success: `${site}/checkout/${reservaId}?status=sucesso`,
        pending: `${site}/checkout/${reservaId}?status=pendente`,
        failure: `${site}/checkout/${reservaId}?status=falha`,
      },
      auto_return: "approved",
      // o webhook vive como Edge Function do Supabase (Deno), fora da Vercel —
      // roda independente do front e mais perto do banco
      notification_url: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/mp-webhook`,
    },
  });

  return { initPoint: pref.init_point!, preferenceId: pref.id! };
}
