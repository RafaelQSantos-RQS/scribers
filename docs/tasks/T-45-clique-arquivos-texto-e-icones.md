# T-45 — Clique em arquivos de texto (`file`) e ícones reais na árvore

**Status**: `done`

## Objetivo

Corrigir o painel de arquivos para que qualquer arquivo não-imagem (`kind: 'file'`, ex.: `teste/teste.md`) seja clicável para abrir em nova aba e editar, e substituir os símbolos Unicode improvisados (`+📁`, `✎`, `×`) por ícones consistentes via `primeicons`.

## Escopo exato

- Inclui:
  - Instalar `primeicons` via `npm install --prefix apps/web primeicons` e registrar `"node_modules/primeicons/primeicons.css"` em `apps/web/angular.json`.
  - `apps/web/src/app/file-panel/file-panel.html` e `file-panel.css`:
    - Renderizar `node.kind === 'file'` como `<button type="button" class="file-button">` clicável chamando `selectFile(node.file)` (com estado ativo e `aria-current`), igual a `typ`.
    - Substituir chevrons e ações Unicode (`▸`, `▾`, `+`, `+📁`, `↑`, `✎`, `×`) por ícones `primeicons` (`pi pi-chevron-*`, `pi pi-folder*`, `pi pi-file*`, `pi pi-image`, `pi pi-upload`, `pi pi-pencil`, `pi pi-trash`).
  - `apps/web/src/app/file-panel/file-panel.spec.ts`:
    - Testar clique em arquivo `kind: 'file'` em subpasta (ex.: `teste/teste.md`) emitindo `fileSelected`.
- Não inclui:
  - Alterações no backend ou novas funcionalidades além do clique/ícones.

## Pré-requisitos / dependências

- T-44 — editor multi-extensão e abas.

## Critério de pronto

- [x] Arquivos com `kind: 'file'` (ex.: `teste/teste.md`) são clicáveis no `file-panel` e abrem em nova aba no `Workspace`.
- [x] `primeicons` instalado e carregado no build Angular; `file-panel.html` sem símbolos Unicode improvisados (`+📁`, `✎`, `×`).
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: dependência `primeicons` instalada via `npm install`.

## Referências

- `apps/web/src/app/file-panel/file-panel.html`, `file-panel.css`, `file-panel.spec.ts`
- `apps/web/angular.json`
