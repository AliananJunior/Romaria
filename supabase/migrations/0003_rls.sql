-- ============================================================================
--  RLS — participante enxerga só o que é dele; admin enxerga tudo.
--  Regra de ouro: escrita de reserva e pagamento NÃO passa direto pela tabela.
--  Só entra pelas RPC SECURITY DEFINER (segurar_assento / confirmar_pagamento).
--  Então aqui a gente libera SELECT com cuidado e praticamente proíbe write direto.
-- ============================================================================

alter table participantes enable row level security;
alter table excursoes    enable row level security;
alter table onibus       enable row level security;
alter table assentos     enable row level security;
alter table reservas     enable row level security;
alter table pagamentos   enable row level security;

-- ---------------------------------------------------------------------------
-- participantes: cada um cuida da própria linha; admin vê todos
-- ---------------------------------------------------------------------------
create policy participante_le_se_mesmo on participantes
  for select using (user_id = auth.uid() or is_admin());

create policy participante_cria_se_mesmo on participantes
  for insert with check (user_id = auth.uid());

create policy participante_edita_se_mesmo on participantes
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- excursões: qualquer um vê as abertas; admin faz todo o CRUD
-- ---------------------------------------------------------------------------
create policy excursao_publica_aberta on excursoes
  for select using ((status = 'aberta' and arquivada_em is null) or is_admin());

create policy excursao_admin_escreve on excursoes
  for all using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------------------
-- ônibus e assentos: leitura liberada pra montar o mapa; escrita só admin
-- (assento nunca é escrito à mão — nasce do trigger gerar_assentos)
-- ---------------------------------------------------------------------------
create policy onibus_leitura on onibus
  for select using (arquivado_em is null or is_admin());
create policy onibus_admin_escreve on onibus
  for all using (is_admin()) with check (is_admin());

create policy assentos_leitura on assentos
  for select using (true);
create policy assentos_admin_escreve on assentos
  for all using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------------------
-- reservas: participante lê as SUAS; admin lê todas.
-- Não tem policy de insert/update pra participante de propósito: quem cria/muda
-- é a RPC (definer), que valida a corrida direito. Sem RPC, sem escrita.
-- ---------------------------------------------------------------------------
create policy reserva_le_propria on reservas
  for select using (
    is_admin()
    or participante_id in (select id from participantes where user_id = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- pagamentos: participante vê os lançamentos das reservas dele; admin vê tudo.
-- Escrita: só service role (webhook) — que roda por fora do RLS.
-- ---------------------------------------------------------------------------
create policy pagamento_le_proprio on pagamentos
  for select using (
    is_admin()
    or reserva_id in (
      select r.id from reservas r
      join participantes p on p.id = r.participante_id
      where p.user_id = auth.uid()
    )
  );
