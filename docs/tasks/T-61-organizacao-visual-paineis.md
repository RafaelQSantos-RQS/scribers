# T-61 — Organização visual dos painéis (Contents, divisórias, títulos e folha do Preview)

**Status**: `done`

## Objetivo

Aplicar os 4 ajustes de organização visual inspirados no Overleaf/Typst: integrar `Contents` à sidebar com chevron colapsável, eliminar bordas duplas nos divisores, padronizar os títulos (`File Tree`, `Contents`, `Preview`) e destacar a página do Preview sobre fundo suave.

## Escopo exato

- Inclui:
  - `apps/web/src/app/contents-panel/contents-panel.ts`, `contents-panel.html`, `contents-panel.css`, `contents-panel.spec.ts`:
    - Remover fundo branco e borda inferior de `.contents__header`, integrando ao fundo da sidebar (`#f9fafb`) com uma única linha divisória no topo.
    - Adicionar botão/chevron (`pi-chevron-down` / `pi-chevron-right`) para colapsar/expandir a lista de headings (`expanded = signal(true)`).
    - Cobrir colapso/expansão no `contents-panel.spec.ts`.
  - `apps/web/src/app/file-panel/file-panel.css` e `apps/web/src/app/contents-panel/contents-panel.css`: remover `border-right` de `:host`.
  - `apps/web/src/app/preview-panel/preview-panel.css`:
    - Remover `border-left` de `:host` e `text-transform: uppercase` de `.preview__title` (padronizando com `File Tree` e `Contents`).
    - Garantir fundo `#f3f4f6` na área de scroll e sombra sutil nas páginas do documento.
  - `apps/web/src/styles.css`:
    - Desenhar linha divisória única de `1px` nos gutters do `.workspace__splitter` (horizontal) e `.workspace__sidebar-splitter` (vertical), acendendo no hover/arraste.
- Não inclui:
  - Alterações no backend ou nos fluxos funcionais.

## Pré-requisitos / dependências

- T-58 — divisor do splitter no hover.
- T-60 — seção `Contents` na barra lateral.

## Critério de pronto

- [x] `Contents` integrado à sidebar (sem linha entre header e headings) com chevron colapsável.
- [x] Divisórias entre `File Tree | Editor | Preview` exibem uma única linha limpa sem vão duplo.
- [x] Títulos `File Tree`, `Contents` e `Preview` com tipografia padronizada.
- [x] Páginas do Preview destacadas sobre fundo suave.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (ajustes de template/TS/CSS em componentes existentes).

## Referências

- `apps/web/src/app/contents-panel/*`
- `apps/web/src/app/file-panel/file-panel.css`
- `apps/web/src/app/preview-panel/preview-panel.css`
- `apps/web/src/styles.css`
