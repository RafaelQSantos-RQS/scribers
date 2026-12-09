# T-55 — Altura exata de `.preview__toolbar` e eliminação do warning `workspace.defaultProjectName`

**Status**: `done`

## Objetivo

Alinhar a altura exata de `.preview__toolbar` com `.tabs` (`2.25rem`) e eliminar o aviso `Missing translation for 'workspace.defaultProjectName'` no console ao abrir o workspace antes do carregamento assíncrono do catálogo.

## Escopo exato

- Inclui:
  - `apps/web/src/app/preview-panel/preview-panel.css`: usar `height: 2.25rem; padding: 0 0.75rem;` em `.preview__toolbar` para igualar exatamente os 36px de `.tabs`.
  - `apps/web/src/app/workspace/workspace.ts` e `workspace.html`: usar `projectName` vazio como fallback e exibir `projectName() || t('workspace.defaultProjectName')` no template via `TranslocoDirective` (evitando `transloco.translate(...)` síncrono antes do HTTP load).
- Não inclui:
  - Alterações no backend ou em outros componentes.

## Pré-requisitos / dependências

- T-54 — estado vazio do editor e alinhamento inicial.

## Critério de pronto

- [x] `.preview__toolbar` e `.tabs` têm exatamente `2.25rem` de altura.
- [x] Nenhum warning `Missing translation for 'workspace.defaultProjectName'` no console.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (edição de CSS/template/TS existentes).

## Referências

- `apps/web/src/app/preview-panel/preview-panel.css`
- `apps/web/src/app/workspace/workspace.ts`, `workspace.html`
