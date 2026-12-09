# T-52 — Remover outline pontilhado de foco no CodeMirror

**Status**: `done`

## Objetivo

Remover o contorno pontilhado padrão (`outline: 1px dotted`) que o tema base do CodeMirror 6 aplica em `.cm-editor.cm-focused` ao focar o editor.

## Escopo exato

- Inclui:
  - `apps/web/src/app/editor/editor.ts`: adicionar `'&.cm-focused': { outline: 'none' }` no `EditorView.theme(...)`.
- Não inclui:
  - Alterações em outros componentes ou estilos globais.

## Pré-requisitos / dependências

- T-51 — foco ao clicar no espaço vazio do editor.

## Critério de pronto

- [x] `.cm-editor.cm-focused` não exibe `outline` pontilhado ao focar.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (ajuste de tema inline do CodeMirror).

## Referências

- `apps/web/src/app/editor/editor.ts`
