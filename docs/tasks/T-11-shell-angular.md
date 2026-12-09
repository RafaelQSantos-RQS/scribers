# T-11 — Shell Angular: rotas, modelos e cliente HTTP

**Status**: `done`

## Objetivo

Deixar a SPA Angular pronta para receber as telas: duas rotas, modelos TypeScript do domínio e um cliente HTTP tipado para a API.

## Escopo exato

- Inclui: rotas `/` (lista de **Projetos**) e `/p/:id` (editor) com componentes placeholder gerados por `ng generate component`; serviço `ApiService` gerado por `ng generate service` com métodos para T-05, T-06, T-09 e T-10; modelos `Project`, `ProjectFile`, `Diagnostic`, `CompileResult`; signals para estado; tema claro único nas folhas de estilo globais; build sem zone.js (padrão Angular 22).
- Não inclui: telas reais, editor, painéis, NgRx, SSR, autenticação, internacionalização, testes unitários de UI.

## Pré-requisitos / dependências

- T-01 — scaffold Angular.

## Critério de pronto

- [ ] `npx ng build` em `apps/web` termina sem erros.
- [ ] Navegar para `/` e `/p/teste` renderiza os placeholders correspondentes.
- [ ] `ApiService` usa apenas os contratos de T-05/T-06/T-09/T-10 e não contém URLs hardcoded fora da base `/api`.
- [ ] `angular.json` não declara polyfill de zone.js.
- [ ] Nenhum componente, serviço, `angular.json` ou `tsconfig*.json` foi criado manualmente; tudo veio de `ng new`/`ng generate`.

## Notas

- Verificado em 2026-12-08: componentes `project-list` e `editor`, serviço `api` e quatro interfaces gerados por CLI; `app.routes.ts` com `/`, `/p/:id` e wildcard; `provideHttpClient()` em `app.config.ts`; `npx ng build` e `ng test` passam. Nenhum `angular.json`/`tsconfig` escrito à mão e nenhum zone.js.
- Formatos de resposta assumidos (`created_at`/`updated_at` string, `kind` string, campo `file` no multipart) precisam ser conferidos quando T-05/T-06/T-09/T-10 integrarem o backend.

## Referências

- `GLOSSARY.md` — termos do domínio usados nos modelos
