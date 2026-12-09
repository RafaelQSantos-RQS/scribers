# ScribeRS

Editor web de documentos técnicos escritos em Typst. O MVP roda apenas em `127.0.0.1:3000`, para uso individual, sem login.

## Pré-requisitos

- Node 24+ e npm 12+ (o Angular CLI 22 roda localmente em `apps/web`).
- Rust 1.100+ via rustup.
- `just` — não vem instalado por padrão:
  - Linux/macOS: `cargo install just`
  - Windows: `winget install --id casey.just` ou `scoop install just`
- Rede disponível para o primeiro `cargo fetch` e `npm install`: os crates do Typst/Axum não estão no cache local.

## Estrutura

- `apps/web/` — SPA Angular 22 (standalone, zoneless, signals, sem SSR).
- `apps/server/` — backend Rust/Axum com o motor Typst embutido.
- `data/` — criado em runtime; contém SQLite e os arquivos dos projetos.
- `docs/tasks/` — índice e tasks do MVP.
- `docs/adr/` — decisões de arquitetura.
- `GLOSSARY.md` — linguagem do domínio.

## Comandos

| Comando | O que faz |
|---|---|
| `just dev` | inicia o backend e o Angular dev server com proxy de `/api` |
| `just dev-server` | inicia só o backend em `127.0.0.1:3000` |
| `just dev-web` | inicia só o dev server do Angular |
| `just build` | builda o frontend e o binário release do backend |
| `just test` | roda os testes Rust e o build do frontend |
| `just check` | `cargo check` + build do frontend |

O binário release serve a SPA e o fallback de rotas como `/p/:id`. O diretório do dist é resolvido nesta ordem:

1. `SCRIBERS_WEB_DIST` — caminho explícito (env var).
2. `web/` (ou `../web/`) ao lado do executável — layout de distribuição.
3. `apps/web/dist/scribers-web/browser` relativo ao diretório de trabalho — desenvolvimento.

Sem nenhum candidato, o servidor sobe normalmente e serve apenas `/api`.

## Regra de scaffolds

Arquivos estruturais do Angular e do Cargo não são escritos à mão: use `ng new`, `ng generate`, `npm install`, `cargo new` e `cargo add`. Exceções manuais (`justfile`, `proxy.conf.json`, este README, o `Cargo.toml` de workspace) são registradas nas notas da task correspondente em `docs/tasks/`.
