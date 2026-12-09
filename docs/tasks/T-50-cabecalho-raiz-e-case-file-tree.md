# T-50 — Botões do cabeçalho `File Tree` na raiz e preservação de case no título

**Status**: `done`

## Objetivo

Garantir que os botões do cabeçalho do painel `File Tree` criem arquivos/pastas/uploads sempre na raiz do projeto (sem herdar a pasta selecionada anteriormente) e preservar o case exato `"File Tree"` no título.

## Escopo exato

- Inclui:
  - `apps/web/src/app/file-panel/file-panel.css`: remover `text-transform: uppercase` de `.panel__title` para exibir `File Tree` exatamente como no catálogo.
  - `apps/web/src/app/workspace/workspace.html`: passar `''` explicitamente nos handlers do cabeçalho (`openCreate('')`, `openCreateFolder('')`, `triggerFilePicker('')`).
  - `apps/web/src/app/file-operations/file-operations.ts` e `file-operations.spec.ts`: garantir que `openCreate('')` / `openCreateFolder('')` / `triggerFilePicker('')` usem a raiz (`''`) mesmo quando `selectedFolder()` estiver preenchido, e cobrir com teste unitário.
- Não inclui:
  - Alterações nas ações do menu de contexto das pastas (continuam criando dentro da pasta clicada).

## Pré-requisitos / dependências

- T-48 — cabeçalho `File Tree` com ações alinhadas à direita.

## Critério de pronto

- [x] `.panel__title` não força `uppercase`, exibindo `File Tree`.
- [x] Clicar no botão de criar pasta do cabeçalho cria na raiz mesmo após selecionar/criar outra pasta.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (ajuste em componente/estilo/spec existentes).

## Referências

- `apps/web/src/app/file-panel/file-panel.css`
- `apps/web/src/app/file-operations/file-operations.ts`, `file-operations.spec.ts`
- `apps/web/src/app/workspace/workspace.html`
