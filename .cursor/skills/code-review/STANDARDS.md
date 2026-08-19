# Padrões de review

## App Router vs Server Actions

| Situação                                | Onde                          |
| --------------------------------------- | ----------------------------- |
| Carregar dados para a tela / outra rota | `page.tsx` (Server Component) |
| Mutação a partir de form                | `actions.ts` + `formAction`   |
| Webhook Stripe, checkout, portal        | `src/app/api/**/route.ts`     |

Errado: page cliente que busca no `useEffect`; `fetch("/api/appointments")` para criar/editar; action usada só para GET.

## Forms

```tsx
const [state, formAction, isPending] = useActionState(action, initialState);

<form action={formAction}>
  <Button type="submit" disabled={isPending}>
    {isPending ? <Loader className="animate-spin" /> : "Salvar"}
  </Button>
  {state.error ? <p>{state.error}</p> : null}
</form>;
```

A action recebe `(_prevState, formData: FormData)` e devolve o mesmo tipo de estado.

Arquivo: sempre `actions.ts`. Não use `action.ts` nem `actions.tsx` (sem JSX nesses arquivos).

## Client boundaries

`"use client"` é contagioso: tudo que importa esse arquivo vira cliente. Extraia o mínimo.

Hooks de UI (`usePhoneMask`, voz, etc.) em `src/hooks/`. Não deixe máscara/debounce copiados em 3 forms.

## Supabase

- RSC / action: `@/utils/supabase/server`
- Browser: `@/utils/supabase/client` só pontual
- `createAdminClient()`: webhook/checkout/bypass RLS — nunca em componente cliente
- Não logue PII (e-mail, telefone, senha, tokens)

## Lint e ruído

- Banido: `console.log`, `console.info`, `console.debug`
- Permitido: `console.error`, `console.warn` (falhas reais de API/webhook)
- Não adicionar `eslint-disable` para silenciar `any` — tipar
