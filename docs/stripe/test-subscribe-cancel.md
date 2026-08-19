# Testar assinatura e cancelamento (modo teste)

Playbook local. O desenho da integração (Checkout, webhook, paywall) está em [`stripe-test-mode-doc.md`](./stripe-test-mode-doc.md). A UI de cancelar na Izi só abre o portal: [`docs/account/account-settings.md`](../account/account-settings.md).

Não simule `status = 'active'` no SQL para este fluxo. Sem `stripe_customer_id` válido o portal não abre. Use Checkout + webhook.

Conta de teste usada neste playbook: `fort88.hug@gmail.com` (`user_id` `9e041199-574a-473e-85ff-e3c5f12a386c`). Não use a conta cortesia (`complimentary = true`).

## O que você deve ver nas tags

- **teste** (amarelo) — trial da Izi, sem assinatura Stripe paga
- **ativo** (verde) — `status = active` ou cortesia (cortesia não entra neste teste)
- **cancelado** (vermelho) — só em `/subscribe`, quando não há mais acesso

Cancelar **no fim do período** deixa a tag **ativo** até a Stripe encerrar a assinatura.

## Pré-requisitos

1. `npm run dev` em `http://localhost:3000`
2. `.env.local` com:
   - `STRIPE_SECRET_KEY` (`sk_test_…`)
   - `STRIPE_PRICE_ID` (`price_…`)
   - `STRIPE_WEBHOOK_SECRET` (`whsec_…`)
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_URL=http://localhost:3000`
3. Stripe Dashboard em **Test mode**
4. Customer Portal ligado: [Billing → Customer portal](https://dashboard.stripe.com/test/settings/billing/portal), com permissão para cancelar

### Webhook local

Terminal separado, deixar aberto:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

O `STRIPE_WEBHOOK_SECRET` do `.env.local` tem que ser o `whsec_…` que **esse** comando imprime. O secret do endpoint no Dashboard é outro. Se trocar o secret, **reinicie** o `next dev`.

## Passo a passo

### 1. Entrar em trial

Faça login na conta de teste. No painel a tag deve ser **teste**.

### 2. Assinar

Com o `stripe listen` rodando:

- LP → `#preco` → Assinar, **ou** `/subscribe` → o mesmo card

O BFF (`POST /api/checkout`) redireciona para `checkout.stripe.com` (`cs_test_…`).

Se aparecer a modal **Link** (“Confirme que é você”):

- em teste **não chega SMS** — digite `000000`, **ou**
- clique **Pagar sem a Link** e pague com cartão

Cartão de teste (sucesso):

| Campo | Valor |
| --- | --- |
| Número | `4242 4242 4242 4242` |
| Validade | qualquer data futura |
| CVC | qualquer 3 dígitos |
| Nome / CEP | qualquer |

Recusa (opcional): `4000 0000 0000 0002`.

Depois do pagamento a Izi abre `/checkout/success`. O plano **só** muda no banco quando o webhook chega (`checkout.session.completed` / `customer.subscription.updated`). Olhe o terminal do `stripe listen`.

Se o Checkout falhar com `resource_missing` no `customer`, a linha tinha um `cus_…` velho. O `/api/checkout` agora ignora customer inexistente e zera os IDs. Clique Assinar de novo.

### 3. Conferir o banco

SQL Editor:

```sql
SELECT status, complimentary, stripe_customer_id, stripe_subscription_id, trial_ends_at
FROM subscriptions
WHERE user_id = '9e041199-574a-473e-85ff-e3c5f12a386c';
```

Esperado: `status = active`, `complimentary = false`, `cus_…` e `sub_…` preenchidos.

### 4. Conferir a Izi

`/dashboard`: tag **ativo**. Configurações da conta → Assinatura → **Abrir portal da Stripe**.

Se ainda aparecer o aviso de trial sem cartão, o webhook não gravou o customer. Volte ao `stripe listen` e ao `SELECT`.

### 5. Cancelar no portal

Na Izi o botão **não** cancela. Ele só abre o Customer Portal.

No portal, cancele a assinatura. O retorno (`return_url`) é `/dashboard`.

Dois desfechos:

**A — Cancelar no fim do período** (padrão do portal)

- Portal mostra “Cancela em …” e **Não cancelar assinatura** (reativar)
- Na Izi a tag continua **ativo** até a data
- Acesso ao painel e à agenda pública segue liberado

**B — Ver paywall ainda hoje**

No Dashboard Stripe (Test mode): Customers → o `cus_…` → a assinatura → **Cancel** → **imediatamente** (não no fim do período).

Com o `stripe listen` aberto, `customer.subscription.deleted` / `updated` grava `canceled` (ou equivalente). Abrir `/dashboard` deve redirecionar para `/subscribe` com a tag **cancelado**.

## Voltar ao trial depois do teste

Use [`docs/sql/trial-reset-user.sql`](../sql/trial-reset-user.sql) (mesmo `user_id`). Isso zera `stripe_subscription_id` e reabre o trial curto. Customer velho na Stripe pode continuar existindo; o Checkout trata `cus_…` inválido sozinho.

Não marque a conta como `complimentary` neste teste.
