# Romaria

Webapp pra organizar excursões de ônibus (romarias) com mapa de assentos estilo
cinema e pagamento via Mercado Pago. Next.js (App Router) + TypeScript + Supabase.

## Stack e decisões

| Escolha | Por quê |
|---|---|
| **Assentos como linhas de tabela** (não só JSONB) | Pra dar `SELECT ... FOR UPDATE` num assento de verdade. Não dá pra travar um elemento de JSON. O `seat_map` JSONB fica só pro layout visual; o trigger `gerar_assentos` materializa as linhas. |
| **Saldo derivado do ledger** | `pagamentos` é livro-razão; o saldo sai da soma (`calcular_saldo`), nunca de um campo que dessincroniza. Estorno entra como valor negativo. |
| **Anti-corrida no banco** | `segurar_assento` trava a linha do assento dentro da transação. Dois cliques simultâneos serializam; o segundo enxerga o hold do primeiro. Defesa em profundidade com a unique index parcial `reserva_ativa_por_assento`. |
| **Webhook idempotente** | `mp_payment_id` é `UNIQUE`; `confirmar_pagamento` faz `ON CONFLICT DO NOTHING`. Evento repetido do MP vira no-op no banco. |
| **Checkout Pro (redirect)** | Pix e cartão sem dado de cartão passar pelo nosso servidor — sem dor de PCI. |
| **Magic link + Google** | Menos atrito pro público; admin é o mesmo Auth com claim `role=admin`. |
| **Regra de negócio no `lib/` e nas RPCs** | UI e route handlers só orquestram — dá pra testar sem subir tela nem servidor (`lib/__tests__`). |

## Estrutura

```
app/            rotas (excursoes, excursao/[id], checkout, minhas-reservas, admin, auth)
components/     MapaAssentos, ResumoPagamento, ui (estados/toast/botao), admin, checkout
lib/            supabase clients, mercadopago, ledger, holds, reservas, types
supabase/
  migrations/   0001 schema · 0002 funções/RPC · 0003 RLS
  functions/    mp-webhook (idempotente) · expira-hold (agendada)
  seed.sql      dados de exemplo local
```

## Fluxo

1. Admin cria excursão + ônibus (mapa de assentos). CRUD segue o padrão do projeto.
2. Participante abre a excursão → mapa estilo cinema (livre/reservado/selecionado).
3. Ao escolher, `segurar_assento` põe o assento em **hold** (15 min).
4. Paga a **entrada** no Mercado Pago; o webhook confirma o assento.
5. Hold não pago expira sozinho (`expira-hold` a cada 2 min) e libera o lugar.

## Rodando

```bash
pnpm install
cp .env.example .env          # preencher chaves Supabase + Mercado Pago
supabase start && supabase db reset   # aplica migrations + seed
pnpm dev
pnpm test                     # testes do domínio (ledger/holds)
```

Para admin, setar a claim no usuário (via painel Supabase → Auth):
`app_metadata = { "role": "admin" }`.

## Pontos sensíveis (marcados como `TODO` no código)

- **LGPD / CPF** — `supabase/migrations/0001_schema.sql` (tabela `participantes`):
  guardar o mínimo, criptografar, purgar depois da viagem.
- **Menor de idade** — mesmo arquivo: exigir data de nascimento + autorização do
  responsável antes de confirmar.
- **Reembolso** — `0001_schema.sql` (tipo `estorno`) e webhook: definir política e
  disparar o refund no MP junto do lançamento negativo.

## Ainda por fazer (scaffold pronto, mesmo padrão)

- CRUD de **ônibus** com editor visual do `seat_map` (espelha o CRUD de excursões).
- Pagamento do **saldo** (nova preferência com `tipo=saldo` na metadata).
- Seletor de ônibus quando a excursão tiver mais de um.
- Ícones do PWA em `public/icons/` (192 e 512).
```
