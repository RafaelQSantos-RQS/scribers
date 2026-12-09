# T-47 — Barra de ações compacta por ícones no painel de arquivos

**Status**: `done`

## Objetivo

Substituir os 3 botões grandes com texto (*New file*, *New folder*, *Upload file*) por uma barra compacta de botões só com ícones (`pi-file-plus`, `pi-folder-plus`, `pi-upload`) alinhada no cabeçalho do painel de arquivos.

## Escopo exato

- Inclui:
  - `apps/web/src/app/file-panel/file-panel.html` e `file-panel.css`: cabeçalho `.panel__header` com título `FILES` à esquerda e slot `<ng-content select="[panel-actions]" />` à direita.
  - `apps/web/src/app/file-operations/file-operations.html`, `file-operations.css`, `file-operations.ts` (se precisar `TooltipModule`):
    - Converter os 3 `<p-button>` para botões só com ícone (`[text]="true"`, `[rounded]="true"`, `size="small"`, `[ariaLabel]`, `[title]`): `pi pi-file-plus`, `pi pi-folder-plus`, `pi pi-upload`, mantendo `data-action="new-file|new-folder|upload-file"`.
  - `apps/web/src/app/workspace/workspace.html`: projetar os botões no `[panel-actions]` do `app-file-panel` (mantendo os diálogos/input fora do fluxo visual do cabeçalho).
  - `apps/web/src/app/file-operations/file-operations.spec.ts` (e `workspace.spec.ts` se necessário): garantir que todos os testes continuem passando.
- Não inclui:
  - Alterações no backend ou nos fluxos dos diálogos.

## Pré-requisitos / dependências

- T-46 — menu de ações com 3 pontinhos na árvore.

## Critério de pronto

- [x] Painel `Files` exibe os 3 botões compactos só com ícone alinhados ao título, com `ariaLabel` e `title`.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (edição de templates/estilos existentes).

## Referências

- `apps/web/src/app/file-operations/file-operations.html`, `file-operations.css`
- `apps/web/src/app/file-panel/file-panel.html`, `file-panel.css`
- `apps/web/src/app/workspace/workspace.html`
