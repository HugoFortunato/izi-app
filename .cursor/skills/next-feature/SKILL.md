---
name: next-feature
description: Implement a Next.js App Router feature in Easy Schedule using page.tsx for reads, actions.ts plus useActionState/formAction for mutations, and Supabase server client. Use when adding a page, form, CRUD flow, or integrating with the database.
---

# Feature no App Router

Siga esta ordem. Não misture GET em action nem mutação em `useEffect`.

## Decisão

1. **Só exibir / outra rota com dados?** → `page.tsx` busca com `createClient()` de `@/utils/supabase/server` e passa props.
2. **Form que grava/atualiza/apaga?** → Client Component + `actions.ts` + `useActionState`.
3. **Stripe / webhook / redirect HTTP?** → `src/app/api/**/route.ts` (veja a skill `stripe-billing`).

## Arquivos típicos

```
src/app/(grupo)/recurso/page.tsx      # Server Component
src/app/(grupo)/recurso/actions.ts    # "use server"
src/components/recurso-form.tsx       # "use client"
```

Nomeie **`actions.ts`**. Não use `action.ts` nem `actions.tsx`.

## Action

```ts
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";

export type RecursoState = {
  success: boolean;
  error?: string;
  message?: string;
};

export async function saveRecurso(
  _prevState: RecursoState,
  formData: FormData
): Promise<RecursoState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { success: false, error: "Não autenticado." };

  const campo = String(formData.get("campo") ?? "").trim();
  if (!campo) return { success: false, error: "Preencha os campos." };

  const { error } = await supabase.from("tabela").insert({ campo });
  if (error) return { success: false, error: "Não foi possível salvar." };

  revalidatePath("/recurso");
  return { success: true, message: "Salvo." };
}
```

## Form

```tsx
"use client";

const [state, formAction, isPending] = useActionState(saveRecurso, {
  success: false,
});

<form action={formAction}>{/* inputs nativos name="..." */}</form>;
```

## Page

- Sem `"use client"`
- `redirect("/signin")` se a rota for privada e não houver user
- Passe dados já buscados para o form (não refetch no client na montagem)

## Depois de gravar

Aplique a skill `lint-changed` nos arquivos novos.
