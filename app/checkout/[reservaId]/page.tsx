import Link from "next/link";
import { notFound } from "next/navigation";
import { criarSupabaseServer } from "@/lib/supabase/server";
import { calcularSaldo, totalPago, type Lancamento } from "@/lib/ledger";
import { ResumoPagamento } from "@/components/resumo-pagamento";
import { Contador } from "@/components/checkout/Contador";
import { BotaoSubmit } from "@/components/ui/botao";
import { pagarEntradaAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ reservaId: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { reservaId } = await params;
  const { status: statusRetorno } = await searchParams;
  const supabase = await criarSupabaseServer();

  // RLS garante que só a reserva do próprio usuário aparece
  const { data: reserva } = await supabase
    .from("reservas")
    .select(
      "id, status, hold_expira_em, assentos(codigo), excursoes(destino, preco, valor_entrada), pagamentos(tipo, valor)",
    )
    .eq("id", reservaId)
    .maybeSingle<{
      id: string;
      status: string;
      hold_expira_em: string | null;
      assentos: { codigo: string };
      excursoes: { destino: string; preco: number; valor_entrada: number };
      pagamentos: Lancamento[];
    }>();

  if (!reserva) notFound();

  const { preco, valor_entrada, destino } = reserva.excursoes;
  const lancamentos = reserva.pagamentos ?? [];
  const saldo = calcularSaldo(preco, lancamentos);
  const pago = totalPago(lancamentos);

  return (
    <section className="mx-auto max-w-md space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-mariano-700">Sua reserva</h1>
        <p className="mt-1 text-sm text-mariano-500">
          {destino} · assento <strong>{reserva.assentos.codigo}</strong>
        </p>
      </div>

      {/* volta do MP redireciona pra cá com ?status=... — dá o retorno pro usuário */}
      {statusRetorno === "sucesso" && (
        <p className="rounded-md bg-mariano-50 px-3 py-2 text-sm text-mariano-700" role="status">
          Pagamento recebido! Assim que o Mercado Pago confirmar, seu assento fica garantido.
        </p>
      )}
      {statusRetorno === "falha" && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          O pagamento não foi concluído. Você pode tentar de novo abaixo.
        </p>
      )}

      <ResumoPagamento preco={preco} valorEntrada={valor_entrada} totalPago={pago} saldo={saldo} />

      {reserva.status === "hold" && reserva.hold_expira_em && (
        <div className="space-y-3">
          <Contador expiraEm={reserva.hold_expira_em} />
          <form action={pagarEntradaAction.bind(null, reserva.id)}>
            <BotaoSubmit enviando="Abrindo pagamento..." className="w-full">
              Pagar entrada e garantir lugar
            </BotaoSubmit>
          </form>
        </div>
      )}

      {reserva.status === "confirmada" && (
        <p className="rounded-md bg-mariano-50 px-3 py-2 text-sm text-mariano-700">
          Assento confirmado! {saldo > 0 && "Quite o saldo até o prazo pra fechar tudo."}
          {/* TODO: fluxo de pagamento do SALDO (nova preferência com tipo 'saldo') */}
        </p>
      )}

      {(reserva.status === "expirada" || reserva.status === "cancelada") && (
        <div className="space-y-2">
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            Essa reserva não está mais ativa.
          </p>
          <Link href="/excursoes" className="text-sm text-mariano-600 underline">
            Escolher outro assento
          </Link>
        </div>
      )}
    </section>
  );
}
