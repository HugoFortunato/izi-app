# Time de agents — Easy Schedule

Hugo é o Head of Eng. O chat em que ele fala é o **orquestrador**: não implementa a feature. Skills e papéis vivem neste repo.

## Pipeline

Skill: `.cursor/skills/delivery-pipeline/SKILL.md`. Linear: `.cursor/skills/linear-delivery/`.

```
PM → (Hugo: segue) → Principal Engineer → (Hugo: segue) → Programmer → Reviewer → QA → (Hugo: Done)
```

Prompts: `Pipeline: <ideia>` ou `Pipeline no ENG-n`.

## Papéis

| Papel              | Arquivo                                | Faz                   | Não faz                |
| ------------------ | -------------------------------------- | --------------------- | ---------------------- |
| PM                 | `.cursor/agents/pm.md`                 | História no Linear    | Código, escolha de lib |
| Principal Engineer | `.cursor/agents/principal-engineer.md` | Desenho + skills      | Implementar a feature  |
| Programmer         | `.cursor/agents/programmer.md`         | Código do plano do PE | Expandir escopo        |
| Reviewer           | `.cursor/agents/reviewer.md`           | Review do diff        | Reescrever sem pedido  |
| QA                 | `.cursor/agents/qa.md`                 | lint, tsc, browser    | Merge, marcar Done     |

Um Programmer por vez.

## Linear

Time **izi team** (`ENG`), projeto **izi**. Handoff em comentário da issue. `Done` na Fase 1 só com o Head.

## Skills de domínio

`next-feature`, `stripe-billing`, `code-review`, `lint-changed`, `tech-stack`. Domínio novo → PE usa `ensure-skill`.
