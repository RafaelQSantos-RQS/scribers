# T-32 — Testes de rota com `tower::ServiceExt::oneshot`

**Status**: `done`

## Objetivo

Trocar o cliente HTTP escrito à mão (servidor TCP real por teste) pelo caminho recomendado pela documentação do axum: chamar o `Router` direto com `oneshot`, sem abrir porta, sem `spawn` e sem `hyper` no meio.

## Escopo exato

- Inclui:
  - Adicionar `tower` como dev-dependency com a feature `util` via `cargo add --dev tower --features util` (regra de CLI do índice).
  - `tests/common/mod.rs` com helpers: diretório temporário, `app()` e envio de requisição devolvendo `(StatusCode, HeaderMap, Bytes)`, incluindo corpo binário (PNG/PDF).
  - Reescrever `tests/health.rs` e os testes de `routes/{mod,projects,files,compile}` para usar os helpers tipados (status como `StatusCode`, corpo como `String`/`Bytes`), preservando as asserções atuais.
  - Remover `src/testutil.rs` e o servidor TCP manual dos testes.
- Não inclui:
  - Criar testes novos de comportamento.
  - Trocar `tokio`/`hyper` como dependências de produção.

## Pré-requisitos / dependências

- T-29 — os testes já estão em arquivos próprios.
- T-31 — os testes de integração passam a usar `app()`.

## Critério de pronto

- [x] Nenhum teste sobe `TcpListener`/`axum::serve`; todos usam `oneshot`.
- [x] O mesmo conjunto de casos continua coberto (200/201/204/400/404/409/500, upload multipart, PNG/PDF binários).
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa.
- [x] `cargo clippy --all-targets --manifest-path apps/server/Cargo.toml` sem avisos.

## Notas

- Origem: auditoria de organização de módulos (o `testutil` da lib não é compilado para os testes de integração, o que forçou `tests/health.rs` a reimplementar o handshake HTTP).
- Ganho colateral: asserções passam a comparar `StatusCode` em vez de `startsWith("HTTP/1.1 200 OK")`.

### Execução

- `cargo add --dev tower --features util` → `tower = { version = "0.5.3", features = ["util"] }`.
- `src/testutil.rs` virou cliente tipado sobre `oneshot` (`get`, `post`, `post_json`, `put_text`, `patch_json`, `delete`, `post_multipart`) devolvendo `TestResponse { status, headers, body }` com `text()`, `content_type()` e `cache_control()`.
- `tests/common/mod.rs` repete o mínimo necessário para a fronteira de crate (`temp_data_dir`, `app`, `get`) e `tests/health.rs` usa esse helper.
- Sumiram o `TcpListener`, o `axum::serve` de teste, o `raw_bytes`/`split_response` dos testes de compilação e as asserções por prefixo de string HTTP.
- `grep` confirma `TcpListener`/`axum::serve` apenas em `lib.rs` (`run()`).
- `cargo test`: 75 unitários + 1 de integração; `cargo clippy --all-targets` sem avisos.

## Referências

- `apps/server/tests/common/mod.rs`
- Documentação do axum — *Testing*
