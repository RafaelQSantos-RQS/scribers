# T-60 — Seção `Contents` (outline de títulos `.typ`) na barra lateral

**Status**: `done`

## Objetivo

Dividir a barra lateral verticalmente em `File Tree` (60%) e `Contents` (40%) com `<p-splitter layout="vertical">`, exibindo os títulos e subtítulos (`=`, `==`, `===`, …) do arquivo `.typ` ativo e permitindo navegar até a linha correspondente ao clicar.

## Escopo exato

- Inclui:
  - Gerar `contents-panel` via Angular CLI (`ng generate component contents-panel`).
  - `apps/web/src/app/contents-panel/contents-panel.ts`, `contents-panel.html`, `contents-panel.css`, `contents-panel.spec.ts`:
    - Extrair headings Typst (`= ...`, `== ...`, `=== ...`, ignorando blocos de código ` ``` ` e comentários `//` / `/* */`) quando o arquivo ativo terminar em `.typ`.
    - Cabeçalho `Contents` (`2.25rem`, borda inferior, mesmo estilo de `File Tree`), lista indentada por nível de heading, estado vazio quando não houver títulos ou o arquivo não for `.typ`.
    - Emitir `{ line, column: 1 }` ao clicar em um item.
  - `apps/web/src/app/workspace/workspace.html`, `workspace.ts`, `workspace.css`, `workspace.spec.ts`:
    - Aninhar `<p-splitter layout="vertical" [panelSizes]="[60, 40]" [minSizes]="[20, 15]" stateKey="scribers-sidebar-layout" stateStorage="local">` dentro do primeiro `#panel` do splitter principal.
    - Conectar `(headingSelected)` de `app-contents-panel` ao `cursorTarget` do `Editor` (mesmo mecanismo dos diagnósticos).
  - `apps/web/src/styles.css`: garantir que o gutter vertical do `.workspace__sidebar-splitter` também apareça apenas no hover/focus/resize.
  - `apps/web/public/i18n/en.json`: adicionar chaves `contents.title`, `contents.ariaLabel`, `contents.empty`.
- Não inclui:
  - Outline para outros formatos além de `.typ` (como `.md`).
  - Alterações no backend.

## Pré-requisitos / dependências

- T-57 — painéis redimensionáveis no Workspace (`p-splitter`).
- T-58 — divisor do splitter visível apenas no hover/arraste.
- T-59 — alinhamento do `.panel__header`.

## Critério de pronto

- [x] Componente `contents-panel` gerado via Angular CLI.
- [x] Sidebar dividida verticalmente (60/40) com `File Tree` no topo e `Contents` embaixo, redimensionável e persistida no `localStorage`.
- [x] `Contents` lista títulos/subtítulos `.typ` com indentação por nível e navega para a linha ao clicar.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: componente `contents-panel` gerado com `ng generate component`.

## Referências

- `apps/web/src/app/workspace/workspace.html`, `workspace.ts`, `workspace.css`
- `apps/web/src/app/file-panel/file-panel.css`
- `apps/web/src/styles.css`
