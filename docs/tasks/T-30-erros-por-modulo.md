# T-30 — Mapeamento de erros no módulo que possui o erro

**Status**: `done`

## Objetivo

Inverter a dependência do hub de erros: hoje `error.rs` importa `db` e `files` para implementar `From`, o que faz o módulo de erro conhecer todos os outros e crescer a cada domínio novo.

## Escopo exato

- Inclui:
  - `src/error.rs` fica só com `ApiError` e `IntoResponse`.
  - `impl From<DbError> for ApiError` vai para `src/routes/mod.rs` (fronteira que já traduz repositório → HTTP).
  - `impl From<FileError> for ApiError` vai para `src/routes/files.rs`.
  - Manter exatamente o mesmo mapeamento (400/404/409/500) e as mesmas mensagens.
- Não inclui:
  - Adotar `thiserror`/`color-eyre` ou trocar `ApiError` por `IntoResponse` por handler.
  - Mudar o formato do corpo de erro.

## Pré-requisitos / dependências

- T-27 — posições finais dos módulos.
- T-28 — o helper de repositório passa a viver em `routes/mod.rs`.

## Critério de pronto

- [x] `src/error.rs` não menciona `db`, `files` nem `compile`.
- [x] Nenhum status code ou mensagem de erro mudou (testes existentes passam sem edição de asserção).
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa.

## Notas

- Origem: auditoria de organização de módulos (o `error.rs` é o único módulo que precisa conhecer todos os domínios).
- Não há ciclo hoje, mas a cada domínio novo o hub cresce; o idioma é o dono do erro expor a conversão.

### Execução

- `error.rs` ficou com 65 linhas e zero dependências internas.
- `impl From<DbError> for ApiError` vive em `routes/mod.rs`, junto de `repository()`/`ensure_project()`; `impl From<FileError> for ApiError` vive em `routes/files.rs`. Como impls de trait são globais no crate, `routes/projects.rs` continua usando `error.into()` no rollback da criação.
- Mapeamento idêntico ao anterior (400 para validação, 404 para ausência, 409 para conflito, 500 para E/S) — nenhum teste precisou de ajuste.
- `cargo test`: 75 unitários + 1 de integração; `cargo clippy --all-targets` sem avisos.

## Referências

- `apps/server/src/error.rs`
- Rust API Guidelines — *C-GOOD-ERR*
