// Tipos do domínio. Ideal é gerar com `supabase gen types typescript`, mas manter
// esse arquivo à mão evita puxar tudo do schema e deixa o domínio explícito.

export type ReservaStatus = "hold" | "confirmada" | "cancelada" | "expirada";
export type ExcursaoStatus = "rascunho" | "aberta" | "encerrada";
export type PagamentoTipo = "entrada" | "saldo" | "estorno";

export interface Excursao {
  id: string;
  destino: string;
  data_saida: string;
  preco: number;
  valor_entrada: number;
  prazo_pagamento: string;
  status: ExcursaoStatus;
  arquivada_em: string | null;
}

// como o corredor entra no meio das colunas, uma coluna pode ser assento ou vão
export type Coluna = string; // letra ("A") ou o literal "corredor"

export interface SeatMap {
  fileiras: number;
  colunas: Coluna[];
  especiais?: Record<string, string>; // "1A" -> "guia", etc.
}

export interface Onibus {
  id: string;
  excursao_id: string;
  nome: string;
  seat_map: SeatMap;
}

export interface Assento {
  id: string;
  onibus_id: string;
  codigo: string;
}

export interface Reserva {
  id: string;
  excursao_id: string;
  assento_id: string;
  participante_id: string;
  status: ReservaStatus;
  hold_expira_em: string | null;
  criado_em: string;
}

// estado de cada assento no mapa estilo cinema
export type EstadoAssento = "livre" | "reservado" | "selecionado";
