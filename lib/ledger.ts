import type { PagamentoTipo } from "./types";

export interface Lancamento {
  tipo: PagamentoTipo;
  valor: number; // estorno vem negativo
}

// Saldo é SEMPRE derivado: preço da vaga menos a soma dos lançamentos. Nunca um
// campo guardado. O banco tem calcular_saldo() com essa mesma conta; essa versão
// pura existe pra UI e testes rodarem sem tocar no Postgres.
export function calcularSaldo(preco: number, lancamentos: Lancamento[]): number {
  const pago = lancamentos.reduce((soma, l) => soma + l.valor, 0);
  return Number((preco - pago).toFixed(2));
}

export function totalPago(lancamentos: Lancamento[]): number {
  return Number(lancamentos.reduce((soma, l) => soma + l.valor, 0).toFixed(2));
}

export function estaQuitada(preco: number, lancamentos: Lancamento[]): boolean {
  return calcularSaldo(preco, lancamentos) <= 0;
}

export function formatarReais(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
