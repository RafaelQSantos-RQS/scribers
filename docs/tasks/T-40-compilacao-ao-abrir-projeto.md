# T-40 — Compilação automática ao abrir projeto

**Status**: `done`

## Objetivo

Disparar a compilação automaticamente assim que o usuário entra em um projeto no workspace, exibindo imediatamente o preview (ou os diagnósticos caso o documento esteja quebrado).

## Escopo exato

- Inclui:
  - `apps/web/src/app/workspace/workspace.ts`: chamar `this.compileNow()` em `loadProject(id)`.
  - `apps/web/src/app/workspace/workspace.spec.ts`: ajustar as asserções de contagem de chamadas de `api.compile` para considerar a compilação inicial no carregamento do projeto.
- Não inclui:
  - Alterações no backend, novas rotas ou mudanças no fluxo de autosave/compilação manual.

## Pré-requisitos / dependências

- T-19 — ligação autosave → compilação → artefatos.

## Critério de pronto

- [x] `loadProject(id)` chama `this.compileNow()` ao entrar no projeto.
- [x] `npm test --prefix apps/web -- --watch=false` passa (14 arquivos, 55 testes).
- [x] `npm run build --prefix apps/web` passa.

## Notas

- Regra de CLI: não se aplica (edição de lógica em arquivo TypeScript existente).

## Referências

- `apps/web/src/app/workspace/workspace.ts`
- `apps/web/src/app/workspace/workspace.spec.ts`
