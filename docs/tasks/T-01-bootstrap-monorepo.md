# T-01 — Bootstrap do monorepo e pré-requisitos

**Status**: `done`

## Objetivo

Criar a estrutura vazia do monorepo e documentar como rodá-lo, sem implementar nenhuma funcionalidade do produto.

## Escopo exato

- Inclui: `.gitignore` (`target/`, `node_modules/`, `dist/`, `data/`); `Cargo.toml` de workspace com membro `apps/server`; scaffold Angular 22 gerado por `ng new ... --directory apps/web --style=css --routing --no-ssr --zoneless` (standalone, zoneless, signals, CSS, sem SSR; `--standalone` se a CLI 22 aceitar a flag); scaffold Rust gerado por `cargo new apps/server --bin`; dependências posteriores adicionadas com `cargo add`/`npm install`; `justfile` com recipes `dev`, `build`, `test`, `check` e recipe padrão de ajuda; `README.md` com pré-requisitos (Node 24, npm 12, Rust 1.100, `just`, rede para o primeiro `cargo fetch`) e comandos.
- Não inclui: código de domínio, rotas HTTP, componentes de tela, instalação global de `just`, autenticação, CI/CD.

## Pré-requisitos / dependências

- Nenhuma.
- Fatos do ambiente: `just` não está instalado; `ng` 22.0.1 e `cargo` 1.100.1 estão disponíveis; crates de Typst/Axum não estão em cache.

## Critério de pronto

- [ ] `just --list` mostra `dev`, `build`, `test` e `check`.
- [ ] `cargo metadata --no-deps` lista `apps/server` como membro do workspace.
- [ ] `apps/web/package.json` declara Angular 22 e `apps/web/angular.json` existe, ambos gerados por `ng new`.
- [ ] Nenhum `angular.json`, `tsconfig*.json` ou boilerplate de componente/serviço foi criado à mão; tudo veio de `ng new`/`ng generate`.
- [ ] Nenhuma versão ou feature do `Cargo.toml` foi escrita à mão; dependências entram via `cargo add`.
- [ ] Exceções manuais (`justfile`, `.gitignore`, `README.md`) estão justificadas em `## Notas`.
- [ ] `README.md` documenta a instalação do `just` e o primeiro build com rede.
- [ ] Nenhuma task posterior precisa criar outro arquivo de configuração de projeto.

## Notas

- Exceções manuais justificadas: `justfile`, `.gitignore`, `README.md` e o `Cargo.toml` de workspace não têm comando oficial de CLI que produza o conteúdo necessário.
- Verificado em 2026-12-08: `cargo metadata --no-deps` lista `scribers-server`; `ng version` reporta CLI 22.3.0 / Angular 22.3.2 sem zone.js; `just --version` → 1.45.0 em `/usr/bin/just` (instalado pelo usuário); `just --list` lista `build`, `check`, `default`, `dev`, `dev-server`, `dev-web`, `test`; `just check` passa com `cargo check` + `ng build`, sem PATH customizado.

## Referências

- `docs/adr/0001-compilacao-embarcada-no-backend.md`
- `docs/adr/0002-sqlite-para-metadados-arquivos-no-disco.md`
- `docs/adr/0003-sem-autenticacao-apenas-localhost.md`
