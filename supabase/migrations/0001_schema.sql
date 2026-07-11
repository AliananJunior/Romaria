-- ============================================================================
--  Schema base — Romaria
--  Decisão de fundo: nada de campo derivável guardado solto. Assim como o saldo
--  sai da soma do ledger, a DISPONIBILIDADE do assento sai da existência de uma
--  reserva ativa. Não tem coluna "status" no assento pra dessincronizar.
-- ============================================================================

create extension if not exists "pgcrypto"; -- gen_random_uuid()

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type reserva_status as enum ('hold', 'confirmada', 'cancelada', 'expirada');
create type excursao_status as enum ('rascunho', 'aberta', 'encerrada');
-- estorno entra como valor NEGATIVO no ledger, então a soma continua dando o saldo certo
-- TODO(reembolso): definir a política antes de usar 'estorno' de verdade — quanto
-- devolve conforme a antecedência do cancelamento, e disparar o refund no MP
-- (POST /v1/payments/{id}/refunds) junto com o lançamento negativo, pra não
-- estornar no banco sem devolver o dinheiro (e vice-versa).
create type pagamento_tipo as enum ('entrada', 'saldo', 'estorno');

-- ---------------------------------------------------------------------------
-- Participantes  (1 pra 1 com auth.users; admin é claim no JWT, não é linha aqui)
-- ---------------------------------------------------------------------------
create table participantes (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null unique references auth.users (id) on delete cascade,
  nome         text not null check (length(trim(nome)) > 0),
  -- TODO(LGPD): documento é dado sensível. Guardar só se realmente precisar pra
  -- emissão de nota/seguro da viagem, criptografar em repouso e ter rotina de purga
  -- depois que a excursão encerra. Não expor em nenhuma view/endpoint público.
  documento    text,
  -- TODO(menor de idade): se for aceitar menor, precisa de data_nascimento aqui e
  -- exigir responsável/autorização assinada antes de confirmar a reserva. Bloquear
  -- na regra de negócio (segurar_assento) enquanto a autorização não existir.
  criado_em    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Excursões
-- ---------------------------------------------------------------------------
create table excursoes (
  id               uuid primary key default gen_random_uuid(),
  destino          text not null check (length(trim(destino)) > 0),
  data_saida       timestamptz not null,
  preco            numeric(10, 2) not null check (preco > 0),        -- valor cheio da vaga
  valor_entrada    numeric(10, 2) not null check (valor_entrada > 0),-- a entrada que confirma o assento
  prazo_pagamento  date not null,                                    -- até quando dá pra quitar o saldo
  status           excursao_status not null default 'rascunho',
  arquivada_em     timestamptz,                                      -- soft delete: some da lista, não apaga histórico
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now(),
  -- entrada não pode ser maior que o total, senão o saldo nasce negativo
  constraint entrada_ate_preco check (valor_entrada <= preco)
);

-- ---------------------------------------------------------------------------
-- Ônibus  (layout visual no JSONB; os assentos "de verdade" viram linhas abaixo)
-- ---------------------------------------------------------------------------
create table onibus (
  id           uuid primary key default gen_random_uuid(),
  excursao_id  uuid not null references excursoes (id) on delete cascade,
  nome         text not null check (length(trim(nome)) > 0),
  -- seat_map: { "fileiras": 11, "colunas": ["A","B","corredor","C","D"],
  --             "especiais": { "1A": "guia" } }
  -- "corredor" numa coluna = espaço vazio, não vira assento.
  seat_map     jsonb not null,
  arquivado_em timestamptz,
  criado_em    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Assentos  (linha por assento — é ISSO que a gente trava com FOR UPDATE)
-- ---------------------------------------------------------------------------
create table assentos (
  id         uuid primary key default gen_random_uuid(),
  onibus_id  uuid not null references onibus (id) on delete cascade,
  codigo     text not null,                    -- ex.: "1A", "12D"
  criado_em  timestamptz not null default now(),
  unique (onibus_id, codigo)                   -- não existe assento duplicado no mesmo ônibus
);

-- ---------------------------------------------------------------------------
-- Reservas
-- ---------------------------------------------------------------------------
create table reservas (
  id              uuid primary key default gen_random_uuid(),
  excursao_id     uuid not null references excursoes (id) on delete cascade,
  assento_id      uuid not null references assentos (id) on delete restrict,
  participante_id uuid not null references participantes (id) on delete restrict,
  status          reserva_status not null default 'hold',
  hold_expira_em  timestamptz,                 -- só faz sentido enquanto status='hold'
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

-- A CONSTRAINT que impede dois caras no mesmo lugar, no nível do banco: no máximo
-- UMA reserva ativa (hold ou confirmada) por assento. Reserva expirada/cancelada
-- não conta, então o lugar volta a ficar livre sozinho quando o hold vence.
create unique index reserva_ativa_por_assento
  on reservas (assento_id)
  where status in ('hold', 'confirmada');

create index reservas_participante_idx on reservas (participante_id);
create index reservas_excursao_idx on reservas (excursao_id);
-- pra varredura do cron de expiração ser barata
create index reservas_hold_vencendo_idx
  on reservas (hold_expira_em)
  where status = 'hold';

-- ---------------------------------------------------------------------------
-- Pagamentos (LEDGER)  — cada linha é um lançamento; saldo é derivado da soma
-- ---------------------------------------------------------------------------
create table pagamentos (
  id            uuid primary key default gen_random_uuid(),
  reserva_id    uuid not null references reservas (id) on delete restrict,
  tipo          pagamento_tipo not null,
  valor         numeric(10, 2) not null check (valor <> 0),  -- estorno é negativo
  -- ISSO aqui é a idempotência do webhook: o mesmo pagamento do MP nunca entra duas vezes.
  -- Vários NULLs são permitidos (lançamento manual sem id do MP), mas id repetido = barrado.
  mp_payment_id text unique,
  mp_status     text,                                        -- espelho do status do MP (approved, etc.)
  criado_em     timestamptz not null default now()
);

create index pagamentos_reserva_idx on pagamentos (reserva_id);

-- ---------------------------------------------------------------------------
-- atualizado_em automático
-- ---------------------------------------------------------------------------
create or replace function touch_atualizado_em()
returns trigger language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger trg_excursoes_touch before update on excursoes
  for each row execute function touch_atualizado_em();
create trigger trg_reservas_touch before update on reservas
  for each row execute function touch_atualizado_em();
