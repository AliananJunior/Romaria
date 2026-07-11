-- Dados de exemplo pro ambiente local (supabase db reset roda isso no fim).
-- O ônibus dispara o trigger gerar_assentos, então os assentos nascem sozinhos.

insert into excursoes (id, destino, data_saida, preco, valor_entrada, prazo_pagamento, status)
values (
  '11111111-1111-1111-1111-111111111111',
  'Aparecida do Norte',
  now() + interval '30 days',
  200.00,
  50.00,
  (now() + interval '25 days')::date,
  'aberta'
);

insert into onibus (excursao_id, nome, seat_map)
values (
  '11111111-1111-1111-1111-111111111111',
  'Ônibus 1 — Executivo',
  -- 11 fileiras, 2 poltronas de cada lado do corredor
  '{"fileiras": 11, "colunas": ["A", "B", "corredor", "C", "D"], "especiais": {"1A": "guia"}}'::jsonb
);
