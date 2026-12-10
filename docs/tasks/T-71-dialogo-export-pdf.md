# T-71 — Diálogo "Export as PDF"

**Status**: `done`  
**Dependências**: T-70  
**App**: `apps/web`  
**Estimativa**: 6h (4–8h)

## Objetivo

Criar o diálogo onde o usuário escolhe páginas, padrão de PDF, PDF/UA-1 e tagged PDF, e dispara o download com essas opções.

## Escopo exato

- Inclui:
  - Componente novo gerado por `ng generate component` (regra obrigatória do índice), ex.: `pdf-export-dialog`, com `p-dialog` modal seguindo `file-name-dialog`.
  - Campo de texto para intervalo de páginas (`1-3,5,7-`; vazio = todas) com dica inline e validação client-side básica; `p-select` para o padrão (`default / 1.7 / 2.0 / A-2b / A-2u`); toggles (`p-checkbox` ou `p-toggleSwitch`) para "PDF/UA-1 (accessible)" e "Tagged PDF".
  - Regras de UI: UA-1 ligado força e desabilita "Tagged PDF"; padrões `2.0` e `A-*` desabilitados enquanto UA-1 estiver ligado.
  - Botão "Export" que emite as opções e fecha; "Cancel" sem efeito. Estado de erro vindo do backend exibido no diálogo (transloco, `workspace.errors.exportPdf`).
  - Chaves novas em `apps/web/public/i18n/en.json` (título, labels, dica de páginas, erro) e seus usos via TranslocoDirective.
  - Spec do componente cobrindo: normalização tagged quando UA-1 ligado, desabilitar `A-*` com UA-1, emissão das opções.
- Não inclui:
  - Ligar o diálogo ao menu do projeto (T-72).
  - Grid visual de páginas (fora de escopo do planejamento).

## Critérios de aceite

- [x] Diálogo abre, permite escolher as quatro opções e emite um `PdfExportOptions` válido.
- [x] Com UA-1 ativo, tagged é `true` e os padrões `2.0`/`A-*` estão desabilitados.
- [x] Textos vêm de `en.json`; nenhum texto novo hardcoded no template.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: componente criado com `npx ng generate component pdf-export-dialog --standalone --style=css --skip-tests=false` em `apps/web`.
- O Typst 0.15 rejeita tagged PDF com page ranges; o campo de páginas avisa e o backend desliga `tagged` automaticamente quando não há UA-1.
- `en.json` é compartilhado com T-72 — se rodarem em paralelo, integrar o catálogo antes do merge.
- Consultar a skill `optimus-ui` para as props exatas de `p-select` e do toggle antes de escrever o template.
- A lista de padrões é carregada do backend via `ApiService.pdfStandards()` e passada ao diálogo; rótulos e valores não são mais hardcoded no front-end.
- Erros de páginas ficam no campo e desabilitam o botão; erros do backend aparecem em toast `p-toast` (`MessageService` injetado no Workspace), não dentro do diálogo.
- Botão de confirmação rotulado apenas "Export".

## Referências

- `apps/web/src/app/file-operations/file-name-dialog/` (padrão de `p-dialog`)
- `apps/web/src/app/api.ts`, `apps/web/src/app/models/`
- `apps/web/public/i18n/en.json`
- `docs/tasks/PLANEJAMENTO-EXPORT-PDF.md` (decisões 3–6)
