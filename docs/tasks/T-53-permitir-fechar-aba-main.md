# T-53 — Permitir fechar a aba `main.typ`

**Status**: `done`

## Objetivo

Permitir que o usuário feche qualquer aba aberta no editor, incluindo `main.typ`, exibindo o botão de fechar em todas as abas e tratando o estado sem abas abertas no `Workspace`.

## Escopo exato

- Inclui:
  - `apps/web/src/app/editor-tabs/editor-tabs.html`, `editor-tabs.ts`, `editor-tabs.spec.ts`:
    - Remover a restrição que ocultava o botão de fechar e bloqueava `close('main.typ')`.
  - `apps/web/src/app/workspace/workspace.ts`, `workspace.html`, `workspace.spec.ts`:
    - Remover `if (name === MAIN_FILE) return;` em `closeTab(name)`.
    - Quando a última aba for fechada, limpar `activeTab` (`''`), `content` (`''`) e `editorError` (`null`) sem reabrir `main.typ` à força.
    - Atualizar os testes que afirmavam que `main.typ` não tinha botão de fechar e cobrir o fechamento de `main.typ`.
- Não inclui:
  - Remover a proteção de `main.typ` na árvore de arquivos (renomear/excluir o arquivo `main.typ` continua protegido).

## Pré-requisitos / dependências

- T-15 — painel de arquivos e abas do editor.

## Critério de pronto

- [x] `main.typ` exibe botão de fechar e pode ser fechada (e reaberta clicando na árvore).
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (edição de componentes/specs existentes).

## Referências

- `apps/web/src/app/editor-tabs/editor-tabs.html`, `editor-tabs.ts`, `editor-tabs.spec.ts`
- `apps/web/src/app/workspace/workspace.ts`, `workspace.spec.ts`
