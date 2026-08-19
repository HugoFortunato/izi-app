---
name: code-review
description: Review Easy Schedule diffs against project standards (App Router vs Server Actions, forms, Supabase, client boundaries, lint). Use when reviewing pull requests, examining code changes, or when the user asks for a code review.
---

# Code review — Easy Schedule

Revise o diff (não o repositório inteiro, salvo pedido explícito).

1. Liste arquivos alterados (`git diff` / `git status`).
2. Aplique o checklist abaixo e o detalhe em [STANDARDS.md](STANDARDS.md).
3. Reporte por severidade. Não reescreva o código a menos que o usuário peça correção.

## Checklist

- [ ] `page.tsx` lê dados; mutações estão em `actions.ts` (nunca `action.ts` / `actions.tsx`)
- [ ] Forms usam `useActionState` + `<form action={formAction}>`
- [ ] Sem `"use client"` em page/layout; client só onde há state/eventos/hooks
- [ ] Supabase server em RSC/actions; admin client nunca no browser
- [ ] Hooks reutilizáveis em `src/hooks/`; sem duplicar máscaras/fetch
- [ ] Sem `console.log` / `console.info` / `console.debug`
- [ ] Sem `select("*")` novo se colunas específicas bastam
- [ ] `revalidatePath` / `redirect` corretos após mutação
- [ ] Route Handler só para webhook/checkout/portal — não para form interno
- [ ] Tipos explícitos; sem `any` novo; sem `eslint-disable` sem justificativa

## Formato

- 🔴 **Crítico**: bloqueia merge (bug, vazamento, padrão quebrado)
- 🟡 **Sugestão**: vale corrigir agora se o diff já toca o arquivo
- 🟢 **Nice to have**: opcional

Cada item: arquivo + o que está errado + correção objetiva (1–2 linhas).
