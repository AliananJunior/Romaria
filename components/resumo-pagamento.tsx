import { formatarReais } from "@/lib/ledger";

// Mostra a conta da reserva: total, quanto já entrou e o saldo. Saldo vem calculado
// do ledger (nunca de um campo solto), então bate sempre com os lançamentos.
export function ResumoPagamento({
  preco,
  valorEntrada,
  totalPago,
  saldo,
}: {
  preco: number;
  valorEntrada: number;
  totalPago: number;
  saldo: number;
}) {
  const quitado = saldo <= 0;
  return (
    <div className="rounded-lg border border-mariano-100 bg-white p-4">
      <Linha rotulo="Valor da vaga" valor={preco} />
      <Linha rotulo="Já pago" valor={totalPago} />
      <div className="my-2 h-px bg-mariano-100" />
      {quitado ? (
        <p className="font-semibold text-mariano-700">Tudo quitado 🎉</p>
      ) : (
        <>
          <Linha rotulo="Saldo devedor" valor={saldo} destaque />
          <p className="mt-2 text-xs text-mariano-400">
            Entrada de {formatarReais(valorEntrada)} confirma o assento; o resto pode quitar até o prazo.
          </p>
        </>
      )}
    </div>
  );
}

function Linha({ rotulo, valor, destaque }: { rotulo: string; valor: number; destaque?: boolean }) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="text-sm text-mariano-500">{rotulo}</span>
      <span className={destaque ? "font-semibold text-mariano-700" : "text-sm"}>
        {formatarReais(valor)}
      </span>
    </div>
  );
}
