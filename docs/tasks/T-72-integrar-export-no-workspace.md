# T-72 — Integrar o diálogo de export ao Workspace

**Status**: `done`  
**Dependências**: T-71  
**App**: `apps/web`  
**Estimativa**: 2h (1–3h)

## Objetivo

Substituir o download direto do item "Export as PDF" do menu do Projeto pela abertura do diálogo, disparando o download com as opções escolhidas.

## Escopo exato

- Inclui:
  - `apps/web/src/app/workspace/workspace.ts`: importar o novo componente, adicionar signal com as opções/visibilidade, trocar `command` do menu por `openPdfExport()`, e `downloadPdf(options)` usando `api.pdfUrl(...)`; manter `disabled: !pdfUrl()`.
  - `apps/web/src/app/workspace/workspace.html`: montar o diálogo filho e ligar `(exportRequested)` ao download.
  - `apps/web/src/app/workspace/workspace.spec.ts`: ajustar o teste que hoje clica em "Export as PDF" para verificar a abertura do diálogo e, em seguida, o `href` final com as opções (incluindo o caso padrão sem opções).
- Não inclui:
  - Mudanças no backend ou no contrato.
  - Novas chaves de i18n (T-71).

## Critérios de aceite

- [x] Clicar em "Export as PDF" abre o diálogo; cancelar não baixa nada.
- [x] Confirmar com opções gera link com os query params corretos; confirmar sem alterar nada mantém a URL anterior.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: edição em componente existente; não se aplica scaffold.
- `workspace.spec.ts` e `en.json` são compartilhados — integrar com a T-71 antes de mergear.

## Referências

- `apps/web/src/app/workspace/workspace.ts`, `workspace.html`, `workspace.spec.ts`
- `docs/tasks/T-71-dialogo-export-pdf.md`
