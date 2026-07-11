import type { Assento, EstadoAssento, Reserva } from "./types";

// Traduz os erros que a RPC segurar_assento levanta (errcode) pra mensagem que dá
// pra mostrar pro usuário sem vazar detalhe interno.
export function traduzirErroReserva(code: string | undefined): string {
  switch (code) {
    case "P0001":
      return "Você precisa completar seu cadastro antes de reservar.";
    case "P0002":
      return "Esse assento não existe mais.";
    case "P0003":
      return "Alguém pegou esse lugar primeiro. Escolha outro.";
    default:
      return "Não deu pra segurar o assento agora. Tente de novo.";
  }
}

// Monta o estado de cada assento pro mapa estilo cinema, cruzando os assentos do
// ônibus com as reservas ativas. "selecionado" é o que o próprio usuário segurou.
export function montarEstadoAssentos(
  assentos: Assento[],
  reservasAtivas: Pick<Reserva, "assento_id" | "participante_id" | "status">[],
  participanteId: string | null,
): Map<string, EstadoAssento> {
  const porAssento = new Map<string, EstadoAssento>();
  for (const a of assentos) porAssento.set(a.id, "livre");

  for (const r of reservasAtivas) {
    if (r.status !== "hold" && r.status !== "confirmada") continue;
    const meu = participanteId && r.participante_id === participanteId;
    porAssento.set(r.assento_id, meu ? "selecionado" : "reservado");
  }
  return porAssento;
}
