# T-31 — Superfície pública mínima do crate

**Status**: `done`

## Objetivo

Fazer a biblioteca expor só o necessário: hoje todos os módulos são `pub mod` (não há um único `pub(crate)`), então `db`, `files`, `state` e `testutil` são API pública apenas porque `main.rs` e os testes precisam deles.

## Escopo exato

- Inclui:
  - `lib.rs` com módulos internos (`mod`/`pub(crate)`), expondo apenas `app()`, `run()` e `ApiError`.
  - `app(data_dir) -> Result<Router, ApiError>`: monta o roteador com o estado padrão, usado pelos testes de integração.
  - `run()`: bootstrap atual de `main.rs` (tracing, config, repositório, bind, `serve`, shutdown), para que o binário continue tendo acesso ao que é interno.
  - `main.rs` reduzido a `#[tokio::main] async fn main() { scribers_server::run().await; }`.
  - Substituir `pub` por `pub(crate)` em itens que só são usados dentro do crate.
- Não inclui:
  - Mudar comportamento de inicialização, logs, bind ou shutdown.
  - Documentar a API pública para publicação no crates.io.

## Pré-requisitos / dependências

- T-30 — as conversões de erro precisam estar nos módulos de rota antes de fechar a visibilidade.
- T-32 depende desta task (o teste de integração passa a usar `app()`).

## Critério de pronto

- [x] `lib.rs` não tem `pub mod` de módulo interno.
- [x] `main.rs` tem no máximo 6 linhas e não importa nenhum módulo interno.
- [x] Nenhum aviso `private_interfaces`/`unreachable_pub` no build.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa, incluindo o teste de integração.

## Notas

- Origem: auditoria de organização de módulos.
- `run()` na lib é o padrão recomendado para binário + lib: o binário é só uma casca e toda a lógica testável vive na biblioteca.

### Execução

- `lib.rs` expõe só `app(data_dir) -> Result<Router, ApiError>`, `run()` e `ApiError`; os sete módulos ficaram privados (`mod compile;` …).
- `main.rs` tem 4 linhas: `#[tokio::main] async fn main() { scribers_server::run().await; }`.
- Todo `pub` interno virou `pub(crate)` (config, db, state, files, compile, routes); `ApiError` segue `pub` porque é reexportado.
- `app()` concentra a montagem de `AppState`, antes duplicada entre `main.rs` e os testes; o teste de integração passou a usar `scribers_server::app(&data_dir)`.
- `cargo test`: 75 unitários + 1 de integração; `cargo clippy --all-targets` sem avisos de visibilidade.

## Referências

- `apps/server/src/lib.rs`
- `apps/server/src/main.rs`
- Rust API Guidelines — *C-VALIDATE* / visibilidade mínima
