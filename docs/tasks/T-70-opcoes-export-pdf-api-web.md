# T-70 — Modelo de opções e URL de PDF no Angular

**Status**: `done`  
**Dependências**: T-67  
**App**: `apps/web`  
**Estimativa**: 1h (0,5–1,5h)

## Objetivo

Preparar o cliente HTTP para montar a URL de export com as opções escolhidas, mantendo o formato dos query params idêntico ao contrato da T-67.

## Escopo exato

- Inclui:
  - Novo modelo em `apps/web/src/app/models/` (ex.: `pdf-export-options.ts`) com `pages`, `standard`, `accessible`, `tagged`; `standard` como união de strings alinhada ao backend.
  - `apps/web/src/app/api.ts`: `pdfUrl(projectId, generation, options?)` monta `pages`, `standard`, `accessible=true`/`tagged=true` apenas quando ativos, preservando a URL atual quando não há opções.
  - `apps/web/src/app/api.spec.ts`: URL sem opções (compatibilidade) e URL com todas as opções.
- Não inclui:
  - Diálogo ou componentes visuais (T-71).
  - Integração no Workspace (T-72).

## Critérios de aceite

- [x] `pdfUrl(id, 2)` continua devolvendo `/api/projects/{id}/pdf?generation=2`.
- [x] `pdfUrl(id, 2, { pages: '1-3,5', standard: '2.0', accessible: true, tagged: true })` gera a URL com todos os params.
- [x] `npm test --prefix apps/web -- --watch=false` passa.

## Notas

- Regra de CLI: modelo é lógica de negócio em arquivo novo dentro de diretório já existente; não é scaffold gerado por `ng generate`. Registrar justificativa.
- `ApiService.encodePath` não se aplica aqui; os valores de `pages`/`standard` são controlados pela UI, mas ainda devem passar por `encodeURIComponent` para não quebrar a URL.

## Referências

- `apps/web/src/app/api.ts`, `apps/web/src/app/api.spec.ts`
- `docs/tasks/T-67-opcoes-export-pdf-backend.md`
