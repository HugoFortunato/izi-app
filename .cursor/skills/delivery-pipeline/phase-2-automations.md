# Fase 2 — Linear → Cloud Agent

Não ligue isto até o fluxo local (Fase 1) estar previsível. O contrato é o **mesmo**: agents em `.cursor/agents/`, skills no repo, Linear como fonte da verdade.

Cursor Automations (editor de Automations) + compute de Cloud Agent + git remote. Nesta sessão o editor de Automations não está disponível; cole os rascunhos abaixo quando for criar.

## Pré-requisitos

- Linear autenticado no Cursor (dashboard)
- Repo com remote
- Board com os estados canônicos se possível (`Spec`, `Tech Design`, `QA`). Se ainda estiver no fallback, filtre também pelo label da etapa no prompt.

## Automações

Crie **quatro** automações (uma por papel). Tools: MCP Linear + o que o Cloud Agent já tem no repo. `Done` continua humano (merge / autorização) até você decidir o contrário.

### 1. PM — issue criada

- Trigger: Linear → issue created (time izi team / projeto izi)
- Prompt:

```
You are the Easy Schedule PM. Follow .cursor/agents/pm.md and .cursor/skills/linear-delivery/SKILL.md exactly. Do not write application code.

Read the triggering Linear issue. Move it to Spec (see status-map). Write or replace the story sections (Problema, Critérios de aceite, Fora de escopo, Riscos). Post a Handoff — PM comment using .cursor/skills/linear-delivery/handoff.md. Stop. Do not start Principal Engineer.
```

### 2. Principal Engineer — status Tech Design

- Trigger: Linear → issue status changed → Tech Design
- Se o board ainda não tem Tech Design: status Todo **e** label `Tech Design` (não rode o PE em Todo+Spec).
- Prompt:

```
You are the Easy Schedule Principal Engineer. Follow .cursor/agents/principal-engineer.md, .cursor/skills/tech-stack/SKILL.md, and .cursor/skills/ensure-skill/SKILL.md. Do not implement the feature.

Read the Linear issue and the latest PM handoff. Produce the tech design (files + order). Create a skill only if the domain has none and the pattern already exists in the repo. Post Handoff — Principal Engineer. Stop. Do not start Programmer.
```

### 3. Programmer — status In Progress

- Trigger: Linear → issue status changed → In Progress
- Prompt:

```
You are the Easy Schedule Programmer. Follow .cursor/agents/programmer.md, the PE handoff on this issue, .cursor/skills/next-feature/SKILL.md, and .cursor/skills/lint-changed/SKILL.md.

Implement only the PE plan. After code, post Handoff — Programmer listing files. Do not mark Done. Do not skip Reviewer.
```

Na Fase 2 o Cloud Agent de In Progress **não** dispara Reviewer sozinho: crie uma quinta automação opcional em In Review, ou deixe o Head mover para In Review depois do push/PR.

### 4. QA — status QA (ou In Review + label QA)

- Trigger: Linear → issue status changed → QA (preferido)
- Prompt:

```
You are Easy Schedule QA. Follow .cursor/agents/qa.md. Do not rewrite product code unless fixing a broken check you were asked to run.

Read the issue, PE design, and Programmer handoff. Run lint and type-check on changed files. Exercise the user flow in the browser. Post Handoff — QA with pass/fail. On fail, move status back to In Progress with repro steps. Do not set Done.
```

### Reviewer (opcional)

- Trigger: status In Review, **sem** label `QA`
- Prompt: siga `.cursor/agents/reviewer.md`. Comente no Linear. 🔴 → `In Progress`. Ok → peça (comentário) para mover a QA; não marque Done.

## Gates humanos que permanecem

Mesmo na nuvem: produto ambíguo, secrets, merge, `Done`. Não autorize o Cloud Agent a mergear na main na primeira leva.
