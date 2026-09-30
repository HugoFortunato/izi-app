---
name: phone-input
description: >-
  Collect and validate phone numbers in Easy Schedule forms with country flag,
  dial code, and Brazil-aware rules. Use when adding or changing telefone,
  celular, phone mask, DDI, bandeira, usePhoneMask, PhoneInput, or client_phone.
---

# Telefone nos formulários

Não adicione `libphonenumber`, `react-phone-number-input` nem pack de bandeiras. Estenda o hook e o `Select` já no repo. Bandeira = emoji a partir do ISO 3166-1 alpha-2.

## Onde vive

| Papel                                                 | Path                                                                                  |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Países + DDI + comprimento nacional                   | `src/lib/phone-countries.ts`                                                          |
| Dígitos, máscara, parse, validar (sem `"use client"`) | `src/lib/phone.ts`                                                                    |
| Máscara controlada                                    | `src/hooks/usePhoneMask.ts`                                                           |
| UI (bandeira + DDI + input + erro)                    | `src/components/phone-input.tsx`                                                      |
| Cadastro                                              | `src/components/signup-form.tsx` + `src/app/(auth)/signup/actions.ts`                 |
| Perfil / celular do profissional                      | `src/components/account-settings-dialog.tsx` + `src/app/(private)/account/actions.ts` |
| Agendamento público                                   | `src/components/schedule-form.tsx` + `src/app/(schedule)/schedule/[id]/actions.ts`    |

Campos que **só exibem** telefone (cards, WhatsApp, confirmação) ficam de fora. Não altere `src/lib/whatsapp-messages.ts`, `src/lib/professional-phone.ts` nem `src/lib/appointment-whatsapp.ts` nesta história.

Hoje o signup duplica a máscara localmente — apague isso e use `PhoneInput`.

## Regras

1. Todo input em que o usuário **digita** telefone usa `PhoneInput`. País padrão `BR`, seletor com bandeira visível e DDI (`+55`).
2. `phone.ts` é importado nas **actions** e no client. A action revalida; não confie só no browser.
3. Brasil (exemplo obrigatório a recusar: `(11) 11111111` / `1111111111`):
   - Aceitar cola com espaços, `()`, hífen, `+55`.
   - DDD na lista Anatel abaixo.
   - 11 dígitos nacionais: terceiro dígito `9` (móvel).
   - 10 dígitos: terceiro dígito `2`–`5` (fixo).
   - Só comprimento 10–11 **não** basta.
4. Outro país: comprimento nacional `min`–`max` da lista. Sem HLR/SMS.
5. Obrigatório vazio → bloqueia. Opcional vazio → ok. Os três forms atuais são obrigatórios.
6. Erro em PT **junto do campo** (`Telefone inválido.`). `aria-invalid` no input. Toast não substitui o texto do campo.
7. Persistência **sem migração e sem coluna nova**:
   - BR: dígitos nacionais (10 ou 11), **sem** prefixo `55` (compatível com o que já está no Auth/metadata e `professionals.phone`).
   - Outro país: E.164 sem `+` (DDI + nacional).
8. Número já gravado: `parseStoredPhone` mostra no input. 10–11 dígitos (ou 12–13 começando com `55`) → BR. Senão, maior DDI que casar; fallback BR.
9. Hidden `phone_country` (ISO2) junto com o valor persistido (`phone` / `client_phone` só dígitos).
10. `doSchedule` hoje **não** valida `client_phone`. Tratar como obrigatório e inválido-rejeita.

## DDD Brasil

```
11-19 21 22 24 27 28 31-35 37 38 41-49 51 53-55
61 62 63 64 65 66 67 68 69 71 73-75 77 79
81-89 91-99
```

## Exemplo

Action (mesmo helper do client):

```ts
import { phoneFieldError, persistPhoneDigits } from "@/lib/phone";

const iso = String(formData.get("phone_country") ?? "BR");
const raw = String(formData.get("phone") ?? "");
const phoneError = phoneFieldError(raw, iso, true);
if (phoneError) {
  return { success: false, error: phoneError, phoneError };
}
const phone = persistPhoneDigits(raw, iso);
```

Form: `<PhoneInput name="phone" required defaultValue={initial} error={state.phoneError} />` com `Select` de `src/components/ui/select` (BR primeiro) + `Input`. Ao trocar o país, atualizar bandeira, DDI e revalidar.

Depois: skill `lint-changed`.
