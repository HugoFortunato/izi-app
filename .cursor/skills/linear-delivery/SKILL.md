---
name: linear-delivery
description: >-
  Move Easy Schedule / izi issues on Linear (izi team, key ENG). Use when
  creating or updating issues, posting pipeline handoffs, changing status
  Spec/Tech Design/In Progress/In Review/QA/Done, or running the delivery
  pipeline.
---

# Linear — Easy Schedule

Time padrão: **izi team** (key `ENG`). Projeto: **izi**. Workspace: `john-store-shopping`.

Antes de mudar status, rode `list_issue_statuses` no time `izi team` e resolva o nome com o mapa abaixo. Não invente time.

## Estados canônicos

Ordem do pipeline:

1. `Backlog` — entrada
2. `Spec` — PM
3. `Tech Design` — Principal Engineer
4. `In Progress` — Programmer
5. `In Review` — Reviewer
6. `QA` — QA
7. `Done` — só com autorização do Head (Fase 1)

`Canceled` / `Duplicate` não fazem parte do fluxo feliz.

## Fallback (board atual)

Se o nome canônico **não** estiver na lista do time:

| Etapa       | Status      | Labels                                         |
| ----------- | ----------- | ---------------------------------------------- |
| Spec        | `Todo`      | adicionar `Spec`; remover `Tech Design` e `QA` |
| Tech Design | `Todo`      | adicionar `Tech Design`; remover `Spec` e `QA` |
| QA          | `In Review` | adicionar `QA`; remover `Spec` e `Tech Design` |

`Backlog`, `In Progress`, `In Review`, `Done` já existem. Nesses, remova os labels `Spec`, `Tech Design` e `QA`.

Labels de tipo (`Feature`, `Bug`, `Improvement`) permanecem. Não os apague ao ajustar labels de etapa.

Detalhe: [status-map.md](status-map.md).

## Issue

Criar com `save_issue` (`team`: `izi team`, `project`: `izi`). Identificador típico: `ENG-n`.

Descrição da história (PM preenche / atualiza):

```markdown
## Problema

## Critérios de aceite

## Fora de escopo

## Riscos
```

O PE **não** substitui essa descrição. Ele acrescenta um comentário de handoff (e, se precisar, uma seção `## Desenho técnico` no final via patch).

## Handoff

Todo avanço de papel vira **comentário** (`save_comment` + `issueId`). Modelo em [handoff.md](handoff.md).

O próximo agent começa por `get_issue` + `list_comments`, não pelo chat.

## Ferramentas

- Ler: `get_issue`, `list_comments`, `list_issue_statuses`
- Escrever: `save_issue` (status, labels, description), `save_comment`
- Sem Linear autenticado: o chat pai registra o handoff no chat e pede para autenticar. Não invente IDs.
