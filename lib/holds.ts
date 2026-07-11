import type { Reserva } from "./types";

// Quanto tempo o assento fica preso esperando a entrada cair. 15 min dá folga pra
// gerar o Pix e pagar sem prender o lugar tempo demais e travar a venda dos outros.
export const HOLD_TTL_MINUTOS = 15;

// hold ativo = ainda tá segurando o lugar (não venceu). Serve pra UI decidir se
// mostra contador ou já libera visualmente o assento.
export function holdAtivo(reserva: Pick<Reserva, "status" | "hold_expira_em">, agora = new Date()): boolean {
  if (reserva.status !== "hold" || !reserva.hold_expira_em) return false;
  return new Date(reserva.hold_expira_em).getTime() > agora.getTime();
}

// segundos que faltam pro hold vencer (0 se já venceu) — alimenta o contador do checkout
export function segundosRestantes(reserva: Pick<Reserva, "hold_expira_em">, agora = new Date()): number {
  if (!reserva.hold_expira_em) return 0;
  const restante = new Date(reserva.hold_expira_em).getTime() - agora.getTime();
  return Math.max(0, Math.floor(restante / 1000));
}
