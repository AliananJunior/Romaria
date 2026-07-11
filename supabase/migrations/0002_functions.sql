-- ============================================================================
--  Funções / RPC — regra de negócio que PRECISA rodar dentro de transação no banco.
--  É aqui que mora a trava anti-corrida e a idempotência do pagamento.
-- ============================================================================

-- admin é uma claim no app_metadata do JWT (setada via painel/service role),
-- não uma linha numa tabela — assim não dá pra virar admin com um UPDATE.
create or replace function is_admin()
returns boolean language sql stable as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- ---------------------------------------------------------------------------
-- cria o participante junto com a conta (auth.users), senão segurar_assento
-- recusaria com "participante não cadastrado" logo no primeiro login.
-- nome sai do metadata do OAuth/magic link; se vier vazio, cai pro e-mail.
-- ---------------------------------------------------------------------------
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into participantes (user_id, nome)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), new.email)
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger trg_auth_user_criado after insert on auth.users
  for each row execute function handle_new_user();

-- ---------------------------------------------------------------------------
-- gera as linhas de assento a partir do seat_map quando o ônibus é criado
-- ---------------------------------------------------------------------------
create or replace function gerar_assentos()
returns trigger language plpgsql as $$
declare
  total_fileiras int := (new.seat_map ->> 'fileiras')::int;
  colunas        jsonb := new.seat_map -> 'colunas';
  fileira        int;
  coluna         text;
begin
  for fileira in 1..total_fileiras loop
    for coluna in select jsonb_array_elements_text(colunas) loop
      -- "corredor" é só o vão entre poltronas, não é lugar pra sentar
      if coluna <> 'corredor' then
        insert into assentos (onibus_id, codigo)
        values (new.id, fileira || coluna);
      end if;
    end loop;
  end loop;
  return new;
end;
$$;

create trigger trg_onibus_gera_assentos after insert on onibus
  for each row execute function gerar_assentos();

-- ---------------------------------------------------------------------------
-- SEGURAR ASSENTO  — o coração anti-corrida
--
-- Dois participantes clicando no mesmo lugar no mesmo instante: o SELECT ... FOR
-- UPDATE na linha do assento serializa os dois. O primeiro pega o lock, cria o
-- hold e libera; o segundo só consegue o lock DEPOIS, já enxerga o hold do primeiro
-- e leva o erro. Sem o lock, os dois leriam "livre" ao mesmo tempo e ambos
-- inseririam — a unique index barraria o segundo com um erro feio de constraint;
-- o lock transforma isso numa mensagem limpa e previsível.
-- ---------------------------------------------------------------------------
create or replace function segurar_assento(
  p_assento_id uuid,
  p_ttl        interval default interval '15 minutes'
)
returns reservas
language plpgsql
security definer                          -- roda com poder pra escrever em reservas...
set search_path = public                  -- ...então trava o search_path (segurança de definer)
as $$
declare
  v_participante_id uuid;
  v_excursao_id     uuid;
  v_reserva         reservas;
begin
  -- de quem é a vez? nunca confio num id vindo do cliente — pego do próprio JWT
  select id into v_participante_id
  from participantes where user_id = auth.uid();
  if v_participante_id is null then
    raise exception 'participante não cadastrado' using errcode = 'P0001';
  end if;

  -- trava a linha do assento: daqui pra frente, ninguém mais mexe nesse assento
  -- até a transação fechar
  perform 1 from assentos where id = p_assento_id for update;
  if not found then
    raise exception 'assento inexistente' using errcode = 'P0002';
  end if;

  -- de brinde já tira do caminho holds vencidos desse assento (o cron também faz,
  -- mas aqui garante que um hold morto não bloqueie o próximo)
  update reservas
     set status = 'expirada'
   where assento_id = p_assento_id
     and status = 'hold'
     and hold_expira_em < now();

  -- ainda tem alguém ativo (hold vivo ou já confirmado)? então o lugar é dele
  if exists (
    select 1 from reservas
     where assento_id = p_assento_id
       and status in ('hold', 'confirmada')
  ) then
    raise exception 'assento indisponível' using errcode = 'P0003';
  end if;

  -- descobre a excursão pelo caminho assento -> onibus -> excursao
  select o.excursao_id into v_excursao_id
    from assentos a join onibus o on o.id = a.onibus_id
   where a.id = p_assento_id;

  insert into reservas (excursao_id, assento_id, participante_id, status, hold_expira_em)
  values (v_excursao_id, p_assento_id, v_participante_id, 'hold', now() + p_ttl)
  returning * into v_reserva;

  return v_reserva;
end;
$$;

-- ---------------------------------------------------------------------------
-- CONFIRMAR PAGAMENTO  — chamado pelo webhook do Mercado Pago (via service role)
--
-- Idempotente de ponta a ponta: se o MP mandar o mesmo evento três vezes, o
-- ON CONFLICT no mp_payment_id garante UM lançamento só. E a confirmação da
-- reserva só acontece junto do INSERT que de fato entrou — reprocessar não
-- reconfirma nem duplica nada.
-- ---------------------------------------------------------------------------
create or replace function confirmar_pagamento(
  p_reserva_id    uuid,
  p_tipo          pagamento_tipo,
  p_valor         numeric,
  p_mp_payment_id text,
  p_mp_status     text default 'approved'
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inserido uuid;
begin
  -- trava a reserva pra não competir com outra confirmação/expiração
  perform 1 from reservas where id = p_reserva_id for update;
  if not found then
    raise exception 'reserva inexistente' using errcode = 'P0002';
  end if;

  insert into pagamentos (reserva_id, tipo, valor, mp_payment_id, mp_status)
  values (p_reserva_id, p_tipo, p_valor, p_mp_payment_id, p_mp_status)
  on conflict (mp_payment_id) do nothing
  returning id into v_inserido;

  -- evento repetido: o insert não entrou, então cai fora sem tocar na reserva
  if v_inserido is null then
    return false;
  end if;

  -- foi a entrada que confirma o assento: sai do hold e vira reserva firme
  if p_tipo = 'entrada' then
    update reservas
       set status = 'confirmada', hold_expira_em = null
     where id = p_reserva_id and status = 'hold';
  end if;

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- SALDO DEVEDOR  — fonte única: preço da vaga menos tudo que já foi pago
-- ---------------------------------------------------------------------------
create or replace function calcular_saldo(p_reserva_id uuid)
returns numeric
language sql stable as $$
  select e.preco - coalesce(sum(p.valor), 0)
    from reservas r
    join excursoes e on e.id = r.excursao_id
    left join pagamentos p on p.reserva_id = r.id
   where r.id = p_reserva_id
   group by e.preco;
$$;

-- ---------------------------------------------------------------------------
-- DISPONIBILIDADE  — pro mapa estilo cinema.
--
-- Detalhe de privacidade: o RLS esconde a reserva alheia, mas o mapa PRECISA saber
-- quais lugares estão ocupados. Essa função definer devolve só o que interessa
-- (assento ocupado e se é MEU), sem vazar quem é o dono dos outros assentos.
-- ---------------------------------------------------------------------------
create or replace function disponibilidade_excursao(p_excursao_id uuid)
returns table (assento_id uuid, e_meu boolean)
language sql
security definer
set search_path = public
as $$
  select r.assento_id,
         r.participante_id in (select id from participantes where user_id = auth.uid()) as e_meu
    from reservas r
   where r.excursao_id = p_excursao_id
     and r.status in ('hold', 'confirmada');
$$;

-- ---------------------------------------------------------------------------
-- EXPIRA HOLDS  — chamado pela edge function agendada; libera assento de quem
-- segurou e não pagou a entrada no prazo do hold
-- ---------------------------------------------------------------------------
create or replace function expira_holds()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_qtd integer;
begin
  update reservas
     set status = 'expirada'
   where status = 'hold'
     and hold_expira_em < now();
  get diagnostics v_qtd = row_count;
  return v_qtd;
end;
$$;
