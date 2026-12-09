# T-26 — Robustez operacional: lib.rs, shutdown, timeout e observabilidade

**Status**: `done`

## Objetivo

Deixar o servidor componível para testes e operável: biblioteca separada do binário, encerramento gracioso, limite de tempo na compilação e logs estruturados.

## Escopo exato

- Inclui:
  - Separar `lib.rs` (módulos, `AppState`, `router`) de `main.rs` (bootstrap), para testes de integração reutilizarem o app sem subir processo.
  - Encerramento gracioso via `axum::serve(...).with_graceful_shutdown(...)` respondendo a Ctrl+C/SIGTERM.
  - Timeout para compilação Typst (ex.: `tokio::time::timeout`) retornando erro 504/500 coerente, em vez de travar indefinidamente.
  - `tracing`/`tracing-subscriber` com nível configurável por env, substituindo `println!`/`eprintln!` quando existirem.
- Não inclui: métricas Prometheus, OpenTelemetry, autenticação, TLS, Docker/CI.

## Pré-requisitos / dependências

- T-02 — esqueleto Axum.
- T-09 — orquestração de compilação.

## Critério de pronto

- [x] `apps/server` tem `lib.rs`; `main.rs` só inicializa config, estado e servidor.
- [x] Ctrl+C encerra o servidor sem derrubar requisições em andamento abruptamente (verificado manualmente).
- [x] Compilação que excede o limite retorna erro HTTP claro e não bloqueia compilações seguintes do mesmo Projeto.
- [x] Logs de inicialização e de erro saem via `tracing`, com nível controlado por `RUST_LOG`.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa (incluindo novos testes de integração usando a lib).

## Notas

- Origem: auditoria de padrões de projeto em Rust solicitada pelo usuário (P3).
- Sem `lib.rs`, sem shutdown, sem timeout de compilação e sem `tracing` (`main.rs`, `compiler.rs`).
- Dependência nova deve ser adicionada com `cargo add` (regra de CLI do índice).

### Execução

- `lib.rs` expõe todos os módulos do servidor; `main.rs` ficou só com `Config`, `AppState`, bind, `serve` e o sinal de shutdown.
- Shutdown gracioso via `with_graceful_shutdown(shutdown_signal())`, que resolve em Ctrl+C ou SIGTERM (SIGTERM apenas em Unix). Verificado no binário release: SIGTERM e SIGINT encerraram o processo e registraram `ScribeRS encerrado`.
- Timeout de Compilação de 60 s (`COMPILE_TIMEOUT`) retorna `ApiError::gateway_timeout` (504). O teste `timeout_should_fail_the_compile_and_not_block_the_next_one` força 1 ns, confirma o 504 e faz uma Compilação seguinte com sucesso no mesmo Projeto.
- `tracing` + `tracing-subscriber` (features `env-filter` e `fmt`) adicionados via `cargo add`; `RUST_LOG` é lido por `EnvFilter` com nível padrão `info`. `println!`/`eprintln!` do servidor foram substituídos por `tracing::info!`/`tracing::warn!`.
- Novo teste de integração `apps/server/tests/health.rs` usa a lib (`scribers_server::routes::router`) sem o binário.
- Limitação: o timeout encerra a espera pela Compilação, mas não cancela a tarefa `spawn_blocking` já iniciada (o Typst termina em segundo plano). Nenhum warning apareceu em debug/release/test.
- `cargo test --manifest-path apps/server/Cargo.toml`: 73 testes unitários + 1 de integração passando; `just test` (Rust + build Angular) também passou ao final da onda.

## Referências

- `apps/server/src/main.rs`
- `apps/server/src/compiler.rs`
- `apps/server/Cargo.toml`
- `docs/adr/0001-compilacao-embarcada-no-backend.md`
