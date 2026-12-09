# T-46 — Menu de ações (`p-menu`) com 3 pontinhos na árvore de arquivos

**Status**: `done`

## Objetivo

Substituir os botões de ação inline em cada linha da árvore de arquivos/pastas por um menu popup do Optimus UI (`p-menu` com `[popup]="true"`) acionado por um botão discreto de 3 pontinhos (`pi pi-ellipsis-v`).

## Escopo exato

- Inclui:
  - `apps/web/src/app/file-panel/file-panel.ts`, `file-panel.html`, `file-panel.css`:
    - Importar `MenuModule`, `Menu` (`@openng/optimus-ui/menu`), `MenuItem` (`@openng/optimus-ui/api`) e `ButtonModule` (`@openng/optimus-ui/button`).
    - Usar `<p-menu #menu [model]="menuItems()" [popup]="true" appendTo="body" />` compartilhado e um botão `pi pi-ellipsis-v` em cada item não-`main.typ` (arquivos e pastas).
    - Para pastas: opções *New file*, *New folder*, *Upload file*, separador, *Rename*, *Delete*.
    - Para arquivos (exceto `main.typ`): opções *Rename*, *Delete*.
  - `apps/web/public/i18n/en.json`: adicionar chave de acessibilidade `files.actionsAria`.
  - `apps/web/src/app/file-panel/file-panel.spec.ts` (e `workspace.spec.ts` se necessário): atualizar testes para abrir o menu `pi-ellipsis-v` antes de acionar rename/delete/new-file-in-folder.
- Não inclui:
  - Alterações no backend ou nos diálogos de operação.

## Pré-requisitos / dependências

- T-45 — clique em arquivos de texto e `primeicons` configurados.

## Critério de pronto

- [x] Cada arquivo/pasta (exceto `main.typ`) exibe apenas o botão `pi pi-ellipsis-v`, abrindo o `<p-menu [popup]="true">` com as ações correspondentes.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (`@openng/optimus-ui` já está instalado; edição em componente existente).

## Referências

- `.agents/skills/optimus-ui/references/components/menu.md`
- `apps/web/src/app/file-panel/file-panel.ts`, `file-panel.html`, `file-panel.css`, `file-panel.spec.ts`
