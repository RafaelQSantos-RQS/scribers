# T-02 — Esqueleto Axum: configuração e health check

**Status**: `done`

## Objetivo

Subir um servidor Axum mínimo com configuração centralizada, Gateway de rotas e health check, base para todas as tasks de backend.

## Escopo exato

- Inclui: dependências adicionadas com `cargo add` (axum, tokio, serde); `Router` com `GET /api/health` retornando `200` e corpo JSON simples; config carregada uma vez: bind fixo `127.0.0.1:3000`, diretório de dados `SCRIBERS_DATA_DIR` com padrão `./data`; estrutura de módulos `config`, `error`, `routes` no crate `apps/server`.
- Não inclui: endpoints de projetos/arquivos/compilação, servir arquivos estáticos (T-20), autenticação, CORS, TLS, variável para mudar o bind (ADR 0003).

## Pré-requisitos / dependências

- T-01 — scaffold do crate Rust.

## Critério de pronto

- [ ] `cargo test -p scribers-server` passa com teste que sobe o router em `127.0.0.1:0` e recebe `200` de `/api/health`.
- [ ] Teste de config confirma que `SCRIBERS_DATA_DIR` altera o diretório e que o padrão é `./data`.
- [ ] Nenhuma chamada de bind usa `0.0.0.0` ou outra interface.
- [ ] `cargo check` e `cargo test` passam sem edição manual de versões/features no `Cargo.toml`; exceção registrada em `## Notas`.

## Notas

- Exceções manuais só são permitidas quando não houver `cargo add` equivalente; registrar aqui o comando ausente e o motivo.
- Verificado em 2026-12-08: `cargo add axum tokio serde serde_json --features tokio/full,serde/derive` (axum 0.8.9, tokio 1.54.1, serde 1.0.229, serde_json 1.0.157) sem editar versões/features na mão; `cargo test -p scribers-server` passa com 4 testes (health em `127.0.0.1:0`, padrão `./data`, override por `SCRIBERS_DATA_DIR` via `from_env`); `just check` passa; nenhum bind em `0.0.0.0`.

## Referências

- `docs/adr/0003-sem-autenticacao-apenas-localhost.md`
