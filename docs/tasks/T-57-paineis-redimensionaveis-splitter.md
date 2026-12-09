# T-57 — Painéis redimensionáveis no Workspace (`p-splitter`)

**Status**: `done`

## Objetivo

Tornar redimensionáveis por arraste os painéis `File Tree`, `workspace__editor` e `workspace__preview` usando `<p-splitter>` do Optimus UI, com persistência de tamanhos no `localStorage`.

## Escopo exato

- Inclui:
  - `apps/web/src/app/workspace/workspace.ts`, `workspace.html`, `workspace.css`:
    - Importar `SplitterModule` (`@openng/optimus-ui/splitter`).
    - Substituir o layout flex direto de `.workspace__body` por `<p-splitter [panelSizes]="[18, 42, 40]" [minSizes]="[12, 20, 20]" stateKey="scribers-workspace-layout" stateStorage="local">` com 3 `<ng-template #panel>` (`app-file-panel`, `.workspace__editor`, `app-preview-panel`).
    - Garantir `height: 100%; min-width: 0; min-height: 0;` nos painéis do splitter e remover `min-width: 20rem` fixo de `.workspace__preview`.
  - `apps/web/src/app/file-panel/file-panel.css` e `apps/web/src/app/preview-panel/preview-panel.css`:
    - Ajustar `:host` (`min-width: 0; width: 100%; height: 100%;`) para não bloquear o redimensionamento abaixo de `15rem` nem quebrar o scroll interno.
  - `apps/web/src/app/workspace/workspace.spec.ts`:
    - Garantir que todos os testes continuem passando e adicionar verificação de que o `p-splitter` renderiza os 3 painéis e divisores.
- Não inclui:
  - Alterações no backend ou novas seções na sidebar.

## Pré-requisitos / dependências

- T-55 — alinhamento de `.preview__toolbar` e `.tabs`.

## Critério de pronto

- [x] `<p-splitter>` renderiza `app-file-panel`, `.workspace__editor` e `app-preview-panel` com divisores arrastáveis e persistência em `localStorage`.
- [x] Scroll do CodeMirror e do Preview continua funcionando dentro dos painéis.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (`@openng/optimus-ui/splitter` já está instalado).
- Evidências:
  - `npm test --prefix apps/web -- --watch=false`: 14 arquivos de teste, 67 testes passando (incluindo verificação de `p-splitter` com 3 painéis e 2 divisores).
  - `npm run build --prefix apps/web`: build de produção concluído sem erros.

## Referências

- `.agents/skills/optimus-ui/references/components/splitter.md`
- `apps/web/src/app/workspace/workspace.ts`, `workspace.html`, `workspace.css`, `workspace.spec.ts`
- `apps/web/src/app/file-panel/file-panel.css`, `apps/web/src/app/preview-panel/preview-panel.css`
