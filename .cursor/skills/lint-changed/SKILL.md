---
name: lint-changed
description: Lint and format only the files touched in this session. Use after editing code, before commit, or when the user asks to lint, prettier, or fix lint on changed files.
---

# Lint dos arquivos alterados

Rode **sempre** depois de editar código neste projeto. Não espere o Husky.

## 1. Descubra os arquivos

Preferência, nesta ordem:

1. Arquivos que você editou nesta conversa
2. `git diff --name-only --diff-filter=ACMR HEAD`
3. `git diff --name-only --diff-filter=ACMR --cached`

Filtre para `*.ts`, `*.tsx`, `*.js`, `*.mjs`, `*.css`, `*.json`, `*.md`.

## 2. Execute

Na raiz do repo:

```bash
npx eslint --fix -- path1 path2
npx prettier --write -- path1 path2
```

Se não houver git, rode nos caminhos que você acabou de gravar.

## 3. Corrija o que restar

Se o ESLint ainda falhar, **corrija o código**. Não adicione `eslint-disable` nem ignore `prettier/prettier`.

`console.log` / `console.info` / `console.debug` são erro. `console.error` e `console.warn` são permitidos.

## 4. Não faça

- `npm run lint` aqui (isso é o **pre-push**, projeto inteiro)
- Pular arquivos “pequenos”
- Formatatar o repositório inteiro sem pedido (`npm run format`)
