---
name: stripe-billing
description: Implement or change Stripe checkout, customer portal, and webhooks in Easy Schedule. Use when touching billing, subscribe, checkout, portal, STRIPE_ secrets, or src/app/api/webhooks/stripe.
---

# Stripe neste projeto

Billing **não** passa por Server Action de form. Use Route Handlers.

| Fluxo                       | Onde                                      |
| --------------------------- | ----------------------------------------- |
| Iniciar checkout            | `src/app/api/checkout/route.ts`           |
| Portal (faturas / cancelar) | `src/app/api/billing/portal/route.ts`     |
| Webhook                     | `src/app/api/webhooks/stripe/route.ts`    |
| Helpers                     | `src/lib/stripe.ts`, `src/lib/billing.ts` |
| UI de plano                 | `src/app/(billing)/`, dialog de conta     |

## Regras

- `runtime = "nodejs"` no webhook (verificar assinatura)
- `constructEvent(rawBody, signature, STRIPE_WEBHOOK_SECRET)` — body **raw** (`request.text()`), nunca `request.json()` antes
- Persistir assinatura com `createAdminClient()` (bypass RLS)
- Não chame Stripe no Client Component além de `redirect` / `window.location` para a URL da API
- Segredos só em `STRIPE_*` no servidor; `NEXT_PUBLIC_` não leva secret
- `console.error` ok; não logue payload completo nem IDs de cliente desnecessários

## Depois de mudar webhook

Lembre o `stripe listen --forward-to localhost:3000/api/webhooks/stripe` e o evento correspondente (checkout.session.completed, subscription updated/deleted).
