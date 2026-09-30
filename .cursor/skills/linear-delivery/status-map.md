# Resolução de status — izi team

1. `list_issue_statuses` com `team`: `izi team`.
2. Para a etapa alvo, escolha o **primeiro** nome que existir na lista:

| Etapa       | Nomes (prioridade)           | Label extra se caiu no fallback |
| ----------- | ---------------------------- | ------------------------------- |
| Backlog     | `Backlog`                    | —                               |
| Spec        | `Spec`, depois `Todo`        | `Spec` se usou `Todo`           |
| Tech Design | `Tech Design`, depois `Todo` | `Tech Design` se usou `Todo`    |
| In Progress | `In Progress`                | —                               |
| In Review   | `In Review`                  | —                               |
| QA          | `QA`, depois `In Review`     | `QA` se usou `In Review`        |
| Done        | `Done`                       | —                               |
| Cancelado   | `Canceled`                   | —                               |

3. `save_issue` com `id` = identificador (`ENG-n`) e `state` = nome resolvido.
4. Labels de etapa: `addLabels` / `removeLabels` só `Spec`, `Tech Design`, `QA`. Nunca `labels` (isso substitui o conjunto inteiro).

Board snapshot (2026-09-09): existem Backlog, Todo, In Progress, In Review, Done, Canceled, Duplicate. Faltam Spec, Tech Design, QA — criar em Team settings → izi team → Issue statuses. Doc Linear: [Pipeline de delivery (agents)](https://linear.app/john-store-shopping/document/pipeline-de-delivery-agents-080d00548deb).
