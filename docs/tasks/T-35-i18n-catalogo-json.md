# T-35 — i18n no Angular: catálogo JSON com inglês

**Status**: `done`

## Objetivo

Ter infraestrutura de tradução no frontend carregada em runtime a partir de um catálogo JSON, com **inglês como único idioma ativo**. Adicionar outro idioma depois deve ser só criar `public/i18n/<lang>.json` e incluí-lo em `availableLangs` — sem mudar componente.

## Escopo exato

- Inclui:
  - Instalar Transloco via Angular CLI: `ng add @jsverse/transloco --langs en --loader Http --project scribers-web` (v8.4.0 estável; a v9 está em alpha e **não** deve ser usada).
  - Conferir o que o schematic gerou: `provideTransloco()` em `src/app/app.config.ts`, `src/app/transloco-loader.ts`, `transloco.config.ts` e o catálogo em `public/i18n/en.json` (o schematic detecta o layout `public/` do Angular 18+).
  - Garantir `defaultLang: 'en'` e `availableLangs: ['en']` (sem `es` como no default do schematic).
  - Garantir que o loader busca `/i18n/${lang}.json` (e não `/assets/i18n/...`), que é o caminho servido pelo `assets` do `angular.json` (`input: "public"`).
  - Popular `public/i18n/en.json` com **os grupos de chaves** que as telas vão usar (`projectList`, `workspace`, `files`, `editor`, `diagnostics`, `preview`, `saveIndicator`, `dialogs`, `common`), ainda com valores vazios ou iguais às chaves — o preenchimento real é T-36.
- Não inclui:
  - Substituir textos dos componentes (T-36), seletor de idioma, detecção de `navigator.language`, outros catálogos, formatação de datas/números por locale, SSR.
  - `@angular/localize`/i18n de build do Angular: o requisito é catálogo JSON em runtime, com uma build só.

## Pré-requisitos / dependências

- T-34 — código e comentários já higienizados (conforme `INDEX.md`), sobre o shell Angular de T-11.

## Critério de pronto

- [x] `@jsverse/transloco` (8.x) está em `apps/web/package.json`; `@ngx-translate` **não** foi adicionado.
- [x] `apps/web/src/app/app.config.ts` tem `provideTransloco()` com `defaultLang: 'en'` e `availableLangs: ['en']`.
- [x] `apps/web/public/i18n/en.json` existe, é JSON válido e contém os grupos de chaves listados no escopo.
- [x] `npm run build --prefix apps/web` passa e gera `apps/web/dist/scribers-web/browser/i18n/en.json`.
- [x] Com `just dev-web` (ou `npm start --prefix apps/web`) no ar, `curl -i http://localhost:4200/i18n/en.json` responde `200` com o JSON do catálogo.
- [x] `npm test --prefix apps/web` continua passando (nenhum componente usa tradução ainda).

## Notas

- Regra de CLI cumprida: instalação e scaffolding pelo `ng add`; só a edição do catálogo, de `availableLangs` e de `rootTranslationsPath` é manual, porque não há comando para o conteúdo. Como o projeto está em Angular 22, verificar se `ng add` exige `--legacy-peer-deps` caso o `@jsverse/transloco` 8.4.0 ainda não liste `@angular/core` 22 nas `peerDependencies`.
- Motivo de Transloco e não `@angular/localize`: o pedido é "aceitar o JSON de keys e ter em inglês", ou seja, trocar/adicionar idioma sem nova build por locale.
- Motivo de já criar os grupos no `en.json`: dá o contrato de chaves antes de T-36 e evita nomes divergentes espalhados.
- Armadilha conhecida: o Transloco carrega `i18n/<lang>.json` por HTTP. Se o loader apontar para `assets/`, o `ng serve` devolve 404 e a UI fica com as chaves cruas.
- O `index.html` já declara `lang="en"`; manter assim (nenhuma troca de idioma em runtime nesta fase).
- Evidências de execução:
  - `npx ng add @jsverse/transloco@8.4.0 --langs en --loader Http --project scribers-web --skip-confirmation` executado sem conflito de `peerDependencies` (SSR: `N`), gerando `transloco.config.ts`, `src/app/transloco-loader.ts`, `public/i18n/en.json` e atualizando `src/app/app.config.ts` com `availableLangs: ['en']` e `defaultLang: 'en'`.
  - `apps/web/public/i18n/en.json` populado com os 9 grupos (`projectList`, `workspace`, `files`, `editor`, `diagnostics`, `preview`, `saveIndicator`, `dialogs`, `common`) e validado via `node -e "JSON.parse(...)"`.
  - `npm run build --prefix apps/web` passou e gerou `apps/web/dist/scribers-web/browser/i18n/en.json`.
  - `curl -i -s http://localhost:4200/i18n/en.json` contra `ng serve` retornou `HTTP/1.1 200 OK` com o JSON do catálogo (dev server encerrado em seguida).
  - `npm test --prefix apps/web -- --watch=false` passou: 14 arquivos de teste, 55 testes.

## Referências

- `apps/web/src/app/app.config.ts`
- `apps/web/angular.json` (`assets.input: "public"`)
- Transloco — *Installation* e *ng-add Schematic*
