# T-64 — Estilizar botão de recompilar no `preview__toolbar` com `p-button`

**Status**: `done`

## Objetivo

Substituir a classe `.preview__btn` do botão de recompilar por `<p-button [text]="true" [rounded]="true" size="small" severity="primary" />`, diferenciando-o visualmente dos controles de zoom e alinhando-o à estética limpa dos ícones do `File Tree`.

## Escopo exato

- Inclui:
  - `apps/web/src/app/preview-panel/preview-panel.ts` e `preview-panel.html`: importar `ButtonModule` e usar `<p-button>` para o botão de recompilar.
  - `apps/web/src/app/workspace/workspace.spec.ts`: ajustar o seletor de `.workspace__compile` para `p-button.workspace__compile button`.
- Não inclui:
  - Alterações de comportamento ou layout.

## Pré-requisitos / dependências

- T-63 — botão de recompilar no `preview__toolbar`.

## Critério de pronto

- [x] Botão de recompilar usa `<p-button>` `text` + `rounded` + `small` + `severity="primary"`.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (edição em componente existente).

## Referências

- `apps/web/src/app/preview-panel/preview-panel.ts`, `preview-panel.html`
- `apps/web/src/app/workspace/workspace.spec.ts`
