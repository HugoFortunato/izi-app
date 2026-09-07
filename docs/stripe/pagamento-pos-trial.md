# Pagamento depois que o trial acaba

O trial da izi é **7 dias sem cartão**. Quando `trial_ends_at` passa e não há `status = active` (nem cortesia), o painel e o link público fecham. O cliente assina o plano mensal (R$ 14,99) no Stripe Checkout. A izi **não lê a Stripe no frontend**: ela lê a tabela `subscriptions` no Supabase.

## O que o cliente vê

| Estado no banco                       | Tag           | O que acontece                     |
| ------------------------------------- | ------------- | ---------------------------------- |
| `trial_ends_at` no futuro, sem Stripe | **teste**     | Painel liberado                    |
| `status = active` ou `complimentary`  | **ativo**     | Painel liberado                    |
| Trial vencido, sem assinatura paga    | **cancelado** | Middleware manda para `/subscribe` |

Rotas bloqueadas sem acesso: `/dashboard`, `/appointments`, `/availability`, `/settings`, `/profile`.

O link público (`/schedule/[id]`) também recusa agendamento se o profissional não tiver acesso.

## Fluxo

```mermaid
flowchart TD
  trial[Trial de 7 dias]
  venceu{trial_ends_at passou e nao e active?}
  paywall["/subscribe — Seu trial acabou"]
  checkout["POST /api/checkout"]
  stripe[Stripe Checkout hospedado]
  pago{Pagou?}
  confirm["GET /api/checkout/confirm?session_id="]
  webhook["POST /api/webhooks/stripe"]
  db[(subscriptions)]
  dash["/dashboard liberado"]
  success["/checkout/success se o banco ainda nao atualizou"]

  trial --> venceu
  venceu -->|nao| dash
  venceu -->|sim| paywall
  paywall -->|Assinar| checkout
  checkout -->|session + metadata.user_id| stripe
  stripe -->|cancelou| paywall
  stripe -->|recusou cartao| stripe
  stripe -->|ok| pago
  pago --> confirm
  pago --> webhook
  confirm -->|sessao paid do usuario logado| db
  webhook -->|assinatura valida| db
  db -->|hasActiveAccess| dash
  confirm -->|ainda sem acesso| success
```

Dois caminhos gravam o plano. Os dois são idempotentes (mesmo `user_id`).

1. **Retorno do Checkout** — `success_url` aponta para `/api/checkout/confirm`. A rota busca a sessão na Stripe, confere se é do usuário logado e se `payment_status` é `paid`, e faz upsert em `subscriptions`.
2. **Webhook** — Stripe chama `/api/webhooks/stripe`. Eventos: `checkout.session.completed`, `customer.subscription.*`, `invoice.paid` / `invoice.payment_succeeded`, `invoice.payment_failed`. Se faltar `user_id` nos metadados, tenta achar o profissional pelo e-mail do customer.

O frontend **não espera** o webhook. Na próxima carga, o middleware lê o banco. Se o webhook falhar e o confirm também, a tela continua em `/subscribe` com a tag **cancelado** — mesmo com a assinatura **Ativa** no Dashboard da Stripe.

## Webhook live

Destino no Dashboard Stripe (**Live**, não Test mode):

- URL: `https://www.iziapp.co/api/webhooks/stripe` **ou** `https://iziapp.co/api/webhooks/stripe`
- A Stripe **não segue redirect**. HTTP **308** = entrega falhou. Use a URL que **não** redireciona (`www` vs apex).
- Signing secret (`whsec_…`) = `STRIPE_WEBHOOK_SECRET` na Vercel **Production**. Depois de colar a env, precisa de um deploy novo.

Eventos mínimos:

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_failed`

## Se o pagamento entrou na Stripe e o painel não

1. Conferir entregas do webhook (tem que ser **200**, não 308/400).
2. `SELECT status, stripe_customer_id, stripe_subscription_id FROM subscriptions WHERE user_id = '…';`
3. Último recurso: [`docs/sql/activate-paid-subscription.sql`](../sql/activate-paid-subscription.sql) com o `cus_…` e o `sub_…` da ficha da assinatura.

## Arquivos

- [`src/app/api/checkout/route.ts`](../../src/app/api/checkout/route.ts) — cria a sessão
- [`src/app/api/checkout/confirm/route.ts`](../../src/app/api/checkout/confirm/route.ts) — confirma no retorno
- [`src/app/api/webhooks/stripe/route.ts`](../../src/app/api/webhooks/stripe/route.ts) — Stripe → banco
- [`src/lib/stripe-subscription-sync.ts`](../../src/lib/stripe-subscription-sync.ts) — upsert compartilhado
- [`src/lib/billing.ts`](../../src/lib/billing.ts) — `hasActiveAccess` / tags
- Playbook local (modo teste): [`test-subscribe-cancel.md`](./test-subscribe-cancel.md)
