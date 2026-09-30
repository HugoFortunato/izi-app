---
name: tech-stack
description: >-
  Easy Schedule / izi technology and library standard for Principal Engineer
  designs and implementation. Use when choosing stack, files, or libraries
  for a feature, or when reviewing whether a design invents new infrastructure.
---

# Stack obrigatória

Não invente framework, ORM, UI kit ou pasta. Se o domínio for novo, o PE cria uma skill a partir do código existente (`ensure-skill`), não uma lib nova.

## Permitido

- Next.js 15 App Router, React 19, TypeScript
- Tailwind CSS 4, Radix / componentes em `src/components/ui/`
- Supabase (`@/utils/supabase/server` em RSC e actions)
- Stripe só em Route Handlers (`stripe-billing`)
- date-fns, Lucide, Sonner, Framer Motion, `js-cookie`, `web-push` (já no repo)
- Hooks reutilizáveis em `src/hooks/` (kebab-case, export `useXxx`)

## Onde o código vive

Decisão completa: rule `app-router-vs-actions` e skill `next-feature`.

- Ler dados / auth gate / `redirect("/signin")` → `page.tsx` (Server Component)
- Mutação de form → `actions.ts` + `useActionState` + `<form action={formAction}>`
- Stripe, webhook, redirect HTTP, cron/serviço externo → `src/app/api/**/route.ts`

## Proibido

- `"use client"` em `page.tsx` / `layout.tsx`
- `fetch("/api/...")` interno se uma Server Action resolve
- `createAdminClient()` no browser
- `action.ts` ou `actions.tsx`
- Novo `console.log` / `console.info` / `console.debug`
- Novo `any` ou `eslint-disable` sem justificativa
- `select("*")` se colunas específicas bastam
- Reescrever primitivos do shadcn; estender `src/components/ui/`

Rules: `forms-server-actions`, `supabase-data`, `client-boundaries`.
