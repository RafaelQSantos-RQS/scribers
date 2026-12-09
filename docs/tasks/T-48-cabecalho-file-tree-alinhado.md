# T-48 — Cabeçalho `File Tree` com ações alinhadas à direita

**Status**: `done`

## Objetivo

Renomear o título do painel lateral de `Files` para `File Tree` e alinhar os 3 botões de ação por ícones na mesma linha do título, à direita.

## Escopo exato

- Inclui:
  - `apps/web/public/i18n/en.json`: atualizar `files.title` para `"File Tree"`.
  - `apps/web/src/app/file-panel/file-panel.html`, `file-panel.css`, `file-panel.ts` (se necessário):
    - Exibir título `File Tree` à esquerda e os 3 botões de ação alinhados à direita na mesma linha (`.panel__header`).
  - `apps/web/src/app/file-operations/file-operations.html`, `file-operations.css`: remover a barra duplicada se os botões forem para o cabeçalho ou alinhar corretamente mantendo `file-operations.spec.ts` e `workspace.spec.ts` passando.
- Não inclui:
  - Alterações no backend ou nos fluxos de criação/upload.

## Pré-requisitos / dependências

- T-47 — barra de ações compacta por ícones.

## Critério de pronto

- [x] Título exibe `File Tree` e os 3 botões de ícone ficam na mesma linha do título, alinhados à direita.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (edição de templates/estilos/catálogo existentes).

## Referências

- `apps/web/public/i18n/en.json`
- `apps/web/src/app/file-panel/file-panel.html`, `file-panel.css`
- `apps/web/src/app/file-operations/file-operations.html`
