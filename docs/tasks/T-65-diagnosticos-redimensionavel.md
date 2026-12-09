# T-65 — Painel de diagnósticos redimensionável (`p-splitter` vertical)

**Status**: `done`

## Objetivo

Permitir redimensionar a altura do painel de diagnósticos (`app-diagnostics-panel`) em relação ao editor usando `<p-splitter layout="vertical">` sempre que houver diagnósticos.

## Escopo exato

- Inclui:
  - `apps/web/src/app/workspace/workspace.html` e `workspace.css`:
    - Quando `diagnostics().length > 0`, envolver a área do editor e `<app-diagnostics-panel>` em `<p-splitter class="workspace__editor-splitter" layout="vertical" [panelSizes]="[75, 25]" [minSizes]="[30, 12]" stateKey="scribers-editor-diagnostics-layout" stateStorage="local">`.
    - Quando `diagnostics().length === 0`, manter o editor ocupando 100% sem divisor.
  - `apps/web/src/app/diagnostics-panel/diagnostics-panel.css`: ajustar `:host` (`width: 100%; height: 100%; min-height: 0;`) e remover `max-height` fixo da lista para acompanhar a altura do splitter.
  - `apps/web/src/styles.css`: aplicar a linha horizontal de `1px` no gutter do `.workspace__editor-splitter` (igual ao `.workspace__sidebar-splitter`).
  - `apps/web/src/app/workspace/workspace.spec.ts`: verificar renderização do `.workspace__editor-splitter` quando há diagnósticos.
- Não inclui:
  - Alterações no backend ou na extração de diagnósticos.

## Pré-requisitos / dependências

- T-57 — `p-splitter` no Workspace.
- T-61 — estilo de gutter único.

## Critério de pronto

- [x] Com diagnósticos, `.workspace__editor-splitter` permite arrastar a altura entre editor e `Diagnostics`.
- [x] Sem diagnósticos, nenhum divisor extra aparece.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (edição de template/estilos/spec existentes).

## Referências

- `apps/web/src/app/workspace/workspace.html`, `workspace.css`, `workspace.spec.ts`
- `apps/web/src/app/diagnostics-panel/diagnostics-panel.css`
- `apps/web/src/styles.css`
