# T-58 — Exibir divisor do `p-splitter` apenas no hover/arraste

**Status**: `done`

## Objetivo

Manter a área de arraste (`4px`) do `<p-splitter>` transparente em repouso e exibir o destaque/handle apenas no `:hover`, `:focus-within` ou durante o redimensionamento.

## Escopo exato

- Inclui:
  - `apps/web/src/styles.css`: estilizar `.workspace__splitter .p-splitter-gutter` e `.p-splitter-gutter-handle` para ficarem transparentes/ocultos em repouso e visíveis no hover/focus/resize.
- Não inclui:
  - Alterações de comportamento ou layout do splitter.

## Pré-requisitos / dependências

- T-57 — painéis redimensionáveis no Workspace (`p-splitter`).

## Critério de pronto

- [x] Divisor do splitter fica transparente em repouso e aparece no hover/arraste.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (ajuste de CSS em `styles.css`).

## Referências

- `apps/web/src/styles.css`
