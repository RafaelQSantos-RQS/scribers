# T-51 — Focar última linha ao clicar no espaço vazio do editor

**Status**: `done`

## Objetivo

Fazer com que clicar na área em branco abaixo da última linha do editor CodeMirror 6 foque o editor e posicione o cursor no final do documento (como no Overleaf).

## Escopo exato

- Inclui:
  - `apps/web/src/app/editor/editor.ts` (e `editor.css` se necessário):
    - Garantir que `.cm-content` ocupe `min-height: 100%` dentro de `.cm-scroller`.
    - Adicionar `EditorView.domEventHandlers({ mousedown })` para que cliques no espaço vazio abaixo do conteúdo (`event.target === view.scrollDOM`) posicionem o cursor em `view.state.doc.length` e foquem o editor.
  - `apps/web/src/app/editor/editor.spec.ts`: adicionar teste unitário cobrindo clique no espaço vazio do `scrollDOM` movendo o cursor para o fim do documento.
- Não inclui:
  - Alterações em outros componentes ou no backend.

## Pré-requisitos / dependências

- T-13 — componente editor CodeMirror 6.

## Critério de pronto

- [x] Clicar abaixo da última linha no editor foca o CodeMirror e move o cursor para o fim do texto.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (ajuste em componente CodeMirror existente).

## Referências

- `apps/web/src/app/editor/editor.ts`, `editor.css`, `editor.spec.ts`
