# T-56 — Botão de menu apenas no hover e abertura por clique direito

**Status**: `done`

## Objetivo

Exibir o botão `...` (`file-menu-trigger`) apenas no `:hover` / `:focus-within` da linha na árvore de arquivos e permitir abrir o mesmo `<p-menu>` com o botão direito (`contextmenu`).

## Escopo exato

- Inclui:
  - `apps/web/src/app/file-panel/file-panel.css`: ocultar `.file-menu-trigger` com `opacity: 0` por padrão e revelar em `.panel__item:hover` e `.panel__item:focus-within`.
  - `apps/web/src/app/file-panel/file-panel.html` e `file-panel.ts`: adicionar `(contextmenu)` nos itens não-`main.typ` e chamar `event.preventDefault()` em `openMenu()`.
  - `apps/web/src/app/file-panel/file-panel.spec.ts`: testar abertura do menu via `contextmenu`.
- Não inclui:
  - Alterações no backend ou em outros componentes.

## Pré-requisitos / dependências

- T-46 — menu de ações (`p-menu`) com 3 pontinhos.

## Critério de pronto

- [x] `.file-menu-trigger` fica oculto fora do hover/focus-within.
- [x] Clique direito (`contextmenu`) em arquivo/pasta (exceto `main.typ`) abre o `<p-menu>`.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (edição de componente/estilo/spec existentes).

## Referências

- `apps/web/src/app/file-panel/file-panel.css`, `file-panel.html`, `file-panel.ts`, `file-panel.spec.ts`
