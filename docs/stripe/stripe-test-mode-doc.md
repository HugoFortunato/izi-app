# Integração Stripe (modo teste)

Validar o fluxograma (está correto no núcleo) e implementar Stripe Checkout em modo teste: card de R$ 14,99/mês na LP, sessão via BFF, webhook como fonte da verdade, trial de 7 dias e paywall no painel + no link público.

## Tarefas

- [x] SQL: tabela subscriptions + trigger de trial 7d + professionals.user_id + RLS; documentar no README
- [x] Client Stripe, POST /api/checkout autenticado, webhook com constructEvent e upsert via service role
- [x] Helper hasActiveAccess, middleware nas rotas privadas, gate no schedule público
- [x] Card R$ 14,99 na LP + páginas /subscribe e /checkout/success
- [x] Gravar professionals.user_id no createActivity e usar no check do link público

## O fluxograma: o que está certo

O núcleo está alinhado com o padrão recomendado pela Stripe:

- O app **não** cobra no cliente: o BFF Next.js cria a Checkout Session com a secret key.
- O pagamento acontece no **Stripe Checkout hospedado** (test mode).
- A Izi grava o plano no **webhook** e, em produção, também no retorno do Checkout (`/api/checkout/confirm`). O frontend só lê `subscriptions`. Fluxo depois do trial: [`pagamento-pos-trial.md`](./pagamento-pos-trial.md).

Isso deve permanecer. Ativar no `success_url` seria a principal armadilha (o usuário volta antes do webhook, ou alguém forja a URL).

## O que falta no desenho

```mermaid
flowchart TD
  user[Usuario]
  lp[LP com card de preco]
  authCheck{Logado?}
  signup[Signup ou Signin]
  bff["POST /api/checkout"]
  stripe[Stripe Checkout test]
  cardOk{Pagamento}
  stay[Permanece no Checkout]
  backOk["success_url /checkout/success"]
  backCancel["cancel_url /#preco"]
  webhook["POST /api/webhooks/stripe"]
  db[Tabela subscriptions]
  izi[Izi libera ou bloqueia]

  user --> lp
  lp -->|Assinar| authCheck
  authCheck -->|nao| signup
  signup --> bff
  authCheck -->|sim| bff
  bff -->|cria session| stripe
  stripe --> cardOk
  cardOk -->|recusado| stay
  cardOk -->|ok| backOk
  stripe -->|cancelou| backCancel
  cardOk -->|ok| webhook
  webhook -->|valida assinatura| db
  db --> izi
```

Pontos que o diagrama original não cobre e que entram nesta implementação:

- **Auth antes do Assinar.** Sem usuário logado não há `user_id` para gravar no Stripe (`client_reference_id` / `metadata`). CTA: logado vai ao checkout; deslogado vai para `/signup` (depois `/signin`) e, com sessão, pode assinar de novo na LP ou em `/subscribe`.
- **Caminho de volta.** Sucesso e cancelamento são redirects da Stripe (`success_url` / `cancel_url`). Independentes do webhook. A página de sucesso só confirma visualmente; o plano só muda no banco via webhook.
- **Falha de cartão.** Recusa no Checkout **não dispara webhook**. O usuário fica na própria tela da Stripe e tenta de novo. Webhook de falha (`invoice.payment_failed`) importa na **renovação**, não no primeiro cartão recusado.
- **Mais eventos.** Além de `checkout.session.completed`: `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`. Sem isso, cancelar no Dashboard da Stripe não derruba o plano na Izi.
- **Trial de 7 dias (sua escolha).** Acesso liberado a partir do `created_at` do usuário, **sem cartão**. Depois do 7º dia, sem `status` `active`/`trialing` no Stripe: paywall no painel **e** link público deixa de aceitar agendamentos.
- **Corrida webhook vs redirect.** `/checkout/success` não assume plano ativo; o middleware/página consulta o banco.

## Cancelamento (Customer Portal) — separado do pagamento

A renovação mensal é da Stripe. Hoje o cliente **não cancela na Izi**: só no Dashboard Stripe. Este fluxo é o cenário self-service (ainda não implementado). Não misturar com o Checkout.

A Izi **não** cancela no banco. Abre o [Customer Portal](https://dashboard.stripe.com/settings/billing/portal). Cancelar, trocar cartão e ver fatura ficam na Stripe. O webhook que já existe (`customer.subscription.updated` / `deleted`) atualiza `subscriptions`.

```mermaid
flowchart TD
  user[Cliente no painel]
  menu[Gerenciar plano]
  portalBff["POST /api/billing/portal"]
  portal[Portal Stripe]
  periodEnd{Cancela no fim do periodo?}
  keep[status active ate o fim do mes]
  webhook["POST /api/webhooks/stripe"]
  db[Tabela subscriptions]
  izi[Izi libera ou bloqueia]
  subscribe["/subscribe + agenda publica fecha"]

  user --> menu
  menu --> portalBff
  portalBff -->|cria session| portal
  portal -->|cancela no fim do periodo| periodEnd
  periodEnd -->|sim| keep
  keep -->|mes acaba| webhook
  periodEnd -->|nao / cancelou na hora| webhook
  webhook -->|updated ou deleted| db
  db --> izi
  izi -->|sem acesso| subscribe
  portal -->|return_url| user
```

Pontos para analisar:

- **Onde na UI.** Dropdown do avatar → **Configurações da conta** → aba **Cancelar assinatura**. Só chama o portal se existir `stripe_customer_id` e a conta **não** for complimentary. Trial de 7 dias sem cartão vê só um aviso. Detalhe da tela: [`docs/account/account-settings.md`](../account/account-settings.md).
- **BFF.** `POST /api/billing/portal` autenticado: `stripe.billingPortal.sessions.create` com `customer` + `return_url` `/dashboard`. Mesmo padrão do checkout: secret key só no server.
- **Portal na Stripe (manual).** Settings → Billing → Customer portal: ligar e permitir cancelar. Preferência: **no fim do período já pago**, não na hora.
- **Acesso até o mês acabar.** Enquanto `status` continuar `active`, `hasActiveAccess` segue liberando painel e link público. Quando vier `deleted` / `canceled`, middleware manda para `/subscribe` e a agenda pública para de aceitar marcação.
- **O que não fazer.** Botão Cancelar que chama `subscriptions.cancel` no app. Sem portal teria que montar troca de cartão, faturas e PCI.

## Modelo de acesso

Acesso liberado se **qualquer** um for verdadeiro:

- `subscriptions.status` em `active` ou `trialing` (Stripe)
- `now < subscriptions.trial_ends_at` (graça de 7 dias no signup)

Caso contrário: rotas privadas redirecionam para `/subscribe`; [`src/app/(schedule)/schedule/[id]/page.tsx`](<../../src/app/(schedule)/schedule/[id]/page.tsx>) mostra agenda indisponível e não aceita booking.

Rotas **com login, sem paywall**: `/subscribe`, `/checkout/success`, `/signin`, `/signup`.

Rotas **com paywall**: `/dashboard`, `/appointments`, `/availability`, `/settings`.

Hoje o middleware em [`src/utils/supabase/middleware.ts`](../../src/utils/supabase/middleware.ts) só exige sessão. Passa a consultar a assinatura do usuário (RLS: cada um lê a própria linha).

O link público não tem sessão do profissional. Por isso [`professionals`](../../README.md) ganha `user_id` (preenchido em [`src/app/(settings)/settings/actions.ts`](<../../src/app/(settings)/settings/actions.ts>)). A página de agenda, no server, resolve `professional.user_id` → `subscriptions` com client service role **só para esse check** (não vaza `stripe_*` no browser).

## Dados (Supabase)

Hoje só existem `professionals` e `appointments` ([README](../../README.md)). Não há billing. Tabela nova, fonte da verdade:

- `subscriptions`: `user_id` (PK, `auth.users`), `stripe_customer_id`, `stripe_subscription_id`, `status`, `price_id`, `trial_ends_at`, `current_period_end`, timestamps
- Trigger `on_auth_user_created`: insert com `status = 'trialing'` e `trial_ends_at = now() + 7 days` (signup atual em [`src/app/(auth)/signup/actions.ts`](<../../src/app/(auth)/signup/actions.ts>) não tem sessão confiável se o e-mail ainda não confirmou; trigger evita RLS quebrado)
- `professionals.user_id uuid unique` — liga o link público ao dono
- RLS: usuário autenticado `SELECT` a própria subscription; writes só via service role (webhook)
- SQL em [`sql/`](./sql) (mesmo padrão das tabelas atuais; o projeto não tem pasta de migrations)

Webhook usa `SUPABASE_SERVICE_ROLE_KEY` num client admin novo (`src/utils/supabase/admin.ts`). Upsert por `user_id` para retries da Stripe.

## Stripe (manual, test mode)

No Dashboard Stripe, **Test mode**:

- Product único, preço recorrente **BRL 14,99 / mês** (`price_...`)
- Webhook endpoint (produção depois; local com `stripe listen --forward-to localhost:3000/api/webhooks/stripe`)

Env em `.env.local` (documentar no README):

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_ID`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_URL` (já citado no README) para `success_url` / `cancel_url`

Não precisa de Stripe.js/Elements: só redirect para a URL da Session. Dependência: `stripe`.

Checkout Session: `mode: 'subscription'`, um `line_item` com o Price ID, `client_reference_id` + `metadata.user_id`, `customer` reutilizado se já existir `stripe_customer_id`, `success_url` `/checkout/success?session_id={CHECKOUT_SESSION_ID}`, `cancel_url` `/#preco`. Se o plano já estiver `active`, não cria session nova.

## UI

**LP** — seção `#preco` em [`src/components/landing/landing-page.tsx`](../../src/components/landing/landing-page.tsx), um card, visual alinhado ao restante (borda `white/10`, mono, fundo `#09090b`):

- Plano único, **R$ 14,99/mês**
- Benefícios: link único de agenda; cliente marca sem conta; painel de horários; confirmação no WhatsApp; você controla a disponibilidade; trial de 7 dias para testar
- CTA Assinar + link no nav (`Preço`)
- Logado: `POST /api/checkout` e redirect; deslogado: `/signup`

**`/subscribe`**: mesmo card para quem o trial acabou e tentou entrar no painel.

**`/checkout/success`**: mensagem de confirmação em andamento; CTA para o dashboard (o layout/middleware decide se já liberou).

Fora de escopo neste teste: Customer Portal. O desenho self-service está na seção **Cancelamento (Customer Portal)** acima. Enquanto isso, cancelar só no Dashboard Stripe + webhook `customer.subscription.deleted` / `updated`.

## Arquivos principais

- `src/lib/stripe.ts` — client Stripe server-side
- `src/lib/billing.ts` — `hasActiveAccess(subscription, now)`
- `src/app/api/checkout/route.ts` — BFF autenticado
- `src/app/api/webhooks/stripe/route.ts` — raw body + `constructEvent`
- `src/utils/supabase/admin.ts`
- `src/components/landing/pricing-card.tsx`
- `src/app/(billing)/subscribe/page.tsx` e `checkout/success/page.tsx`
- Ajustes: landing, middleware, signup docs/SQL, `createActivity` (`user_id`), schedule page, README env + SQL

## Como testar (depois do código)

Cartões de teste Stripe (`4242…` sucesso, `4000 0000 0000 0002` recusa). Local: Stripe CLI encaminhando o webhook. Conferir linha em `subscriptions` e se o paywall / link público reagem a `active` vs trial expirado vs `canceled`.

## Setup manual (obrigatório para testar)

1. Rodar [`sql/billing.sql`](./sql/billing.sql) no SQL Editor do Supabase.
2. No Stripe Dashboard (Test mode), criar o produto recorrente **BRL 14,99 / mês**.
3. Preencher no `.env.local`: `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`.
4. Encaminhar webhooks: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.
