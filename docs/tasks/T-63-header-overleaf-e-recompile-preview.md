# T-63 — Título central com menu no `workspace__header` e botão de recompilar no `preview__toolbar`

**Status**: `done`

## Objetivo

Reorganizar o cabeçalho do workspace no estilo Overleaf: centralizar o título do projeto como botão de menu popup (contendo *Download PDF*), mover o botão de recompilar para o `preview__toolbar` como ícone com tooltip (`pi-refresh`) e reduzir a altura do `workspace__header`.

## Escopo exato

- Inclui:
  - `apps/web/src/app/workspace/workspace.html`, `workspace.css`, `workspace.ts`, `workspace.spec.ts`:
    - `workspace__header` em grid 3 colunas (`1fr auto 1fr`) e altura compacta (`2.5rem`): `← Projects` à esquerda, título central clicável com chevron (`p-menu` popup com *Download PDF*), `app-save-indicator` à direita.
    - Remover botão `Compile` e link `Download PDF` do `workspace__header`.
  - `apps/web/src/app/preview-panel/preview-panel.ts`, `preview-panel.html`, `preview-panel.css`, `preview-panel.spec.ts`:
    - Adicionar inputs `compiling` e `compileDisabled` e output `compileRequested`.
    - Renderizar botão compacto com ícone `pi pi-refresh` (`pi-spin` quando `compiling()`), `pTooltip` (`TooltipModule`) + `title` e `aria-label` no `preview__toolbar`.
- Não inclui:
  - Outras opções no menu do projeto além de *Download PDF* (ex.: renomear projeto, exportar zip).

## Pré-requisitos / dependências

- T-55 — alinhamento de `.preview__toolbar`.

## Critério de pronto

- [x] Título do projeto centralizado no `workspace__header` abre `<p-menu>` com *Download PDF*.
- [x] Botão de recompilar está no `preview__toolbar` com ícone e tooltip.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (`@openng/optimus-ui/menu` e `tooltip` já estão instalados).

## Referências

- `apps/web/src/app/workspace/workspace.html`, `workspace.ts`, `workspace.css`, `workspace.spec.ts`
- `apps/web/src/app/preview-panel/preview-panel.ts`, `preview-panel.html`, `preview-panel.css`, `preview-panel.spec.ts`
