---
name: ensure-skill
description: >-
  Create a project skill from existing Easy Schedule code when a domain has no
  skill yet. Use during Principal Engineer design, when implementing a new
  area (reminders, web-push, auth, availability), or when no matching skill
  exists under .cursor/skills/.
---

# Criar skill se faltar

Só o Principal Engineer (ou o Head pedindo documentação) cria skill. Programmer e QA não.

## Quando

1. Liste pastas em `.cursor/skills/` (hoje: `next-feature`, `stripe-billing`, `code-review`, `lint-changed`, `delivery-pipeline`, `linear-delivery`, `tech-stack`, `ensure-skill`, `phone-input`).
2. A tarefa toca um domínio **sem** skill (ex.: lembretes/`web-push`, auth, agenda pública).
3. O padrão **já existe no repo**. Extraia; não projete uma arquitetura nova na skill.

Não crie skill “por precaução”, nem genérica (`utils`, `helper`).

## Como

Siga o formato Cursor: diretório `.cursor/skills/<nome>/SKILL.md`.

```yaml
---
name: kebab-case-max-64
description: WHAT the skill does. Use when WHEN (termos de gatilho).
---
```

- `description` em terceira pessoa, WHAT + WHEN
- Corpo com menos de 500 linhas; o agente já é esperto — só o que o repo faz de diferente
- Sem `disable-model-invocation` se o agent deve descobrir sozinho no domínio
- Sem paths Windows; referências só um nível abaixo do `SKILL.md`

## Conteúdo

1. Onde vive o código (paths reais).
2. Regras que quebram se ignoradas (ex.: body raw no webhook Stripe).
3. Um exemplo mínimo copiado do padrão atual, não de tutorial externo.

Depois: cite a skill criada no handoff Linear do PE.
