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
                admin/configuracoes → tela de chaves de API (grava .env.local, fora do git)
components/     MapaAssentos, ResumoPagamento, ui (estados/toast/botao), admin, checkout
lib/            supabase clients, mercadopago, ledger, holds, reservas, types, config-local
scripts/        setup-env.mjs → `pnpm setup` interativo que grava o .env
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

## Rodando do zero (máquina limpa)

Pré-requisitos: **Node 20+** e **pnpm** (`npm i -g pnpm`).

### 1. Dependências

```bash
pnpm install
```

### 2. Segredos (nunca vão pro código)

As chaves ficam num `.env` **local**, que o `.gitignore` já ignora — nada de segredo
entra no git. Rode o setup interativo, que pergunta cada valor e escreve o `.env`:

```bash
pnpm setup
```

> Enter em branco mantém o valor atual; segredos não são reexibidos no terminal.
> Dá pra pular chaves e preencher depois — é só rodar `pnpm setup` de novo.

Alternativa por interface: suba o app (passo 4) e vá em **/admin/configuracoes** —
a tela grava em `.env.local` (também fora do git). Vale após reiniciar o `pnpm dev`.

O que você precisa ter em mãos:

| Chave | Onde pega |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API |
| `MERCADO_PAGO_ACCESS_TOKEN`, `MERCADO_PAGO_WEBHOOK_SECRET` | Mercado Pago → Suas integrações |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` em dev |

### 3. Banco (migrations + seed)

Escolha **uma** das rotas:

**A) Supabase local (precisa de Docker).** Reproduz o stack inteiro e roda o seed sozinho:

```bash
supabase start                # sobe Postgres/Auth/Storage em containers (requer Docker Desktop)
supabase db reset             # aplica migrations 0001–0003 + supabase/seed.sql
```

**B) Supabase na nuvem (sem Docker).** Crie um projeto em supabase.com, ponha as chaves
no `.env` (passo 2) e aplique as migrations no banco remoto:

```bash
supabase link --project-ref <ref-do-projeto>
supabase db push              # aplica as migrations em supabase/migrations
```

O seed (`supabase/seed.sql`) é opcional na nuvem — cole o conteúdo no **SQL Editor** do
painel se quiser os dados de exemplo (uma excursão + ônibus + assentos).

### 4. Subir o app

```bash
pnpm dev            # http://localhost:3000  (a raiz redireciona pra /excursoes)
pnpm test           # testes do domínio (ledger/holds)
```

Comandos úteis: `pnpm build` (produção), `pnpm typecheck`, `pnpm lint`.

### 5. Admin

Setar a claim no usuário (painel Supabase → Auth → o usuário):
`app_metadata = { "role": "admin" }`. Depois acesse **/admin**.

## Segredos — como este projeto lida

- Todo segredo é lido de `process.env` no código — **nunca** hardcoded.
- `.env` e `.env*.local` estão no `.gitignore` desde o primeiro commit; só o
  `.env.example` (com as chaves **em branco**) vai pro repositório.
- `pnpm setup` grava o `.env`; a tela **/admin/configuracoes** grava o `.env.local`.
  Em produção, use as variáveis de ambiente do host (ex.: Vercel → Environment Variables).
- Se algum segredo já tiver entrado num commit, troque a chave: no histórico do git
  ela não some só apagando o arquivo.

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
