# Configurações da conta (dados cadastrais)

O profissional informa telefone, e-mail e nome no signup. Celular e e-mail editam-se depois neste modal. Esta tela concentra senha, dados e o atalho de cancelar plano — sem rota `/change-password`.

O cancelamento em si **não acontece no modal**. A aba Assinatura só abre o Customer Portal da Stripe. O fluxograma de pagamento vs cancelamento continua em [`docs/stripe/stripe-test-mode-doc.md`](../stripe/stripe-test-mode-doc.md).

## Onde entra

Dropdown do avatar (inicial) → **Configurações da conta** → modal com abas:

- **Dados** — e-mail do Auth e telefone em `user_metadata.phone` (mesmo campo do signup e do WhatsApp do profissional)
- **Senha** — a action antiga de alterar senha, sem sair da página
- **Avisos** — push 10 minutos antes do horário. Fluxo e teste no celular em [`docs/notificacoes/aviso-10-minutos.md`](../notificacoes/aviso-10-minutos.md)
- **Assinatura** — portal Stripe (cancelar, cartão, faturas). Complimentary e trial sem `stripe_customer_id` só veem um aviso

Username continua só leitura nesta versão.

## Fluxo: atualizar e-mail e telefone

```mermaid
flowchart TD
  user[Profissional logado]
  menu[Dropdown do avatar]
  modal[Modal Configuracoes da conta]
  dados[Aba Dados]
  action["updateAccountProfile"]
  auth[(auth.users email + metadata.phone)]
  pro[(professionals.email)]
  wa[WhatsApp de novos agendamentos]

  user --> menu
  menu --> modal
  modal --> dados
  dados -->|salva e-mail e DDD + numero| action
  action --> auth
  auth -->|e-mail ja efetivado| pro
  auth --> wa
```

- Telefone: `supabase.auth.updateUser({ data: { phone } })`. Sem cartão, sem webhook.
- E-mail: `updateUser({ email })`. Se o projeto confirmar troca de e-mail, o login só muda depois do link; `professionals.email` alinha quando o Auth já tiver o endereço novo (na action ou no próximo carregamento do header).
- O telefone do **cliente** no agendamento continua em `appointments.client_phone`. Não mistura com o do profissional.

## Fluxo: senha (mesmo de antes)

```mermaid
flowchart TD
  modal[Aba Senha]
  check[Confere senha atual com signIn]
  update[updateUser password]
  toast[Toast na hora]

  modal --> check
  check -->|ok| update
  update --> toast
```

Não redireciona mais para `/dashboard?success=password_changed`.

## Fluxo: cancelar (atalho para o portal)

```mermaid
flowchart TD
  aba[Aba Assinatura]
  gate{Tem stripe_customer_id e nao e complimentary?}
  aviso[Aviso: trial ou cortesia]
  bff["POST /api/billing/portal"]
  portal[Customer Portal Stripe]

  aba --> gate
  gate -->|nao| aviso
  gate -->|sim| bff
  bff --> portal
```

Detalhe do período, webhook e paywall: seção **Cancelamento (Customer Portal)** no doc de Stripe.

## Arquivos

- [`src/components/account-settings-dialog.tsx`](../../src/components/account-settings-dialog.tsx)
- [`src/app/(private)/account/actions.ts`](<../../src/app/(private)/account/actions.ts>)
- [`src/app/api/billing/portal/route.ts`](../../src/app/api/billing/portal/route.ts)
- [`src/components/header.tsx`](../../src/components/header.tsx)
