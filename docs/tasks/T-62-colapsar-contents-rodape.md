# T-62 — Encolher painel `Contents` para o rodapé ao colapsar

**Status**: `done`

## Objetivo

Quando o usuário colapsar `Contents` pelo chevron, encolher o painel para a altura apenas do cabeçalho no rodapé da sidebar (dando todo o espaço restante para `File Tree`) e restaurar o tamanho anterior ao expandir novamente.

## Escopo exato

- Inclui:
  - `apps/web/src/app/contents-panel/contents-panel.ts`: emitir `expandedChange = output<boolean>()` ao alternar `expanded` (e permitir controlar ou observar o estado).
  - `apps/web/src/app/workspace/workspace.ts` e `workspace.html`: acompanhar `contentsExpanded` e aplicar a classe `workspace__sidebar-splitter--collapsed` em `.workspace__sidebar-splitter` quando colapsado.
  - `apps/web/src/styles.css`: estilizar `.workspace__sidebar-splitter--collapsed` para que o primeiro painel ocupe o espaço restante (`flex: 1 1 auto !important`), o segundo ocupe apenas o cabeçalho (`flex: 0 0 auto !important; height: auto !important;`) e o gutter fique travado (`pointer-events: none`).
  - `apps/web/src/app/contents-panel/contents-panel.spec.ts` e `workspace.spec.ts`: testar emissão de `expandedChange` e aplicação/remoção da classe de colapso.
- Não inclui:
  - Colapsar o `File Tree` ou persistência separada de `contentsExpanded`.

## Pré-requisitos / dependências

- T-61 — organização visual dos painéis (`Contents` com chevron).

## Critério de pronto

- [x] Colapsar `Contents` encolhe o painel para o rodapé da sidebar; expandir restaura o tamanho anterior do splitter.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (ajuste de estado/CSS em componentes existentes).

## Referências

- `apps/web/src/app/contents-panel/contents-panel.ts`, `contents-panel.spec.ts`
- `apps/web/src/app/workspace/workspace.ts`, `workspace.html`, `workspace.spec.ts`
- `apps/web/src/styles.css`
