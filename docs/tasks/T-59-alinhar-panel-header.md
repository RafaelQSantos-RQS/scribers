# T-59 — Alinhar `.panel__header` com `.tabs` e `.preview__toolbar`

**Status**: `done`

## Objetivo

Alinhar o cabeçalho `File Tree` (`.panel__header`) no topo da barra lateral com a mesma altura (`2.25rem`), borda inferior e alinhamento horizontal de `.tabs` e `.preview__toolbar`.

## Escopo exato

- Inclui:
  - `apps/web/src/app/file-panel/file-panel.css`:
    - Remover `padding: 0.75rem` do `.panel` e aplicar `padding: 0.5rem 0.75rem` em `.panel__list` (e margens laterais em `.panel__status`/`.panel__error`).
    - Definir `height: 2.25rem; box-sizing: border-box; padding: 0 0.75rem; border-bottom: 1px solid var(--p-surface-200, #e5e7eb); background: var(--p-surface-0, #fff);` em `.panel__header`.
- Não inclui:
  - Alterações de comportamento ou estrutura HTML.

## Pré-requisitos / dependências

- T-55 — altura exata de `.preview__toolbar`.

## Critério de pronto

- [x] `.panel__header`, `.tabs` e `.preview__toolbar` têm `2.25rem` de altura e ficam alinhados no topo.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (ajuste de CSS em `file-panel.css`).

## Referências

- `apps/web/src/app/file-panel/file-panel.css`
