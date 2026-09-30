# Comentário de handoff

`save_comment` com `issueId` = identificador da issue (`ENG-n`). Um comentário novo por etapa (não editar o anterior).

```markdown
## Handoff — {papel}

**Feito:** (1–5 linhas do que esta etapa concluiu)

**Artefato:**

- história atualizada / desenho (arquivos e ordem) / lista de arquivos / evidência de teste

**Skills:** nomes das skills usadas, ou skill criada em `.cursor/skills/<nome>/`

**Próximo:** `{estado}` → {próximo papel}

**Blocked:** nenhum
```

Se estiver bloqueado, `**Blocked:**` descreve o motivo e **não** avance o status. O chat pai para e pergunta ao Head.

Papéis: `PM` | `Principal Engineer` | `Programmer` | `Reviewer` | `QA`.
