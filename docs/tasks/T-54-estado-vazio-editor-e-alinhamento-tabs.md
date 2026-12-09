# T-54 — Estado vazio sem aba selecionada e alinhamento de altura `.tabs` / `.preview__toolbar`

**Status**: `done`

## Objetivo

Quando nenhuma aba estiver aberta, manter a barra `.tabs` visível com sua altura fixa, exibir `"Select a file to edit"` na área do editor e alinhar a altura de `.preview__toolbar` com `.tabs`.

## Escopo exato

- Inclui:
  - `apps/web/public/i18n/en.json`: adicionar `"editor.selectFile": "Select a file to edit"`.
  - `apps/web/src/app/editor-tabs/editor-tabs.css`: definir `min-height: 2.25rem` em `.tabs` para manter a barra visível mesmo vazia.
  - `apps/web/src/app/preview-panel/preview-panel.css`: definir `min-height: 2.25rem; box-sizing: border-box` em `.preview__toolbar` para alinhar com `.tabs`.
  - `apps/web/src/app/workspace/workspace.html` e `workspace.css`: renderizar `<app-editor>` apenas quando `activeTab()` existir, exibindo `.workspace__empty` com `t('editor.selectFile')` caso contrário.
  - `apps/web/src/app/workspace/workspace.spec.ts`: verificar exibição de `"Select a file to edit"` ao fechar a última aba.
- Não inclui:
  - Alterações no backend ou nos fluxos de salvamento/compilação.

## Pré-requisitos / dependências

- T-53 — permitir fechar a aba `main.typ`.

## Critério de pronto

- [x] Sem abas abertas, `.tabs` permanece visível e o editor exibe `"Select a file to edit"`.
- [x] `.tabs` e `.preview__toolbar` compartilham `min-height: 2.25rem`.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (edição de templates/estilos/catálogo existentes).

## Referências

- `apps/web/src/app/workspace/workspace.html`, `workspace.css`, `workspace.spec.ts`
- `apps/web/src/app/editor-tabs/editor-tabs.css`
- `apps/web/src/app/preview-panel/preview-panel.css`
