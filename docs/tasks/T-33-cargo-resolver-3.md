# T-33 — Alinhar configuração do Cargo (`resolver = "3"`)

**Status**: `done`

## Objetivo

Alinhar o workspace ao resolver que a edition 2024 pressupõe: o crate é `edition = "2024"`, mas o workspace fixa `resolver = "2"`, que unifica features de dependências de desenvolvimento e de build no mesmo grafo.

## Escopo exato

- Inclui:
  - Trocar `resolver = "2"` por `resolver = "3"` no `Cargo.toml` do workspace.
  - Rodar `cargo build`, `cargo test` e `just test` para confirmar que nenhuma feature dependia da unificação antiga.
- Não inclui:
  - Adicionar `rust-version`/MSRV, `[workspace.lints]`, perfis de release ou `cargo-deny`.

## Pré-requisitos / dependências

- T-31, T-32 — o grafo de dependências precisa estar estável antes de mudar a unificação de features.

## Critério de pronto

- [x] `Cargo.toml` do workspace com `resolver = "3"`.
- [x] `cargo build --release --manifest-path apps/server/Cargo.toml` sem avisos.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa.
- [x] `just test` (Rust + build Angular) passa.

## Notas

- Origem: auditoria de organização de módulos.
- Toolchain local: cargo 1.100.1 / rustc 1.100.1; resolver 3 exige cargo ≥ 1.84.
- Efeito esperado: features de dev-dependencies (ex.: `tower` adicionado em T-32) deixam de ser unificadas em builds que não compilam testes.

### Execução

- `Cargo.toml` da raiz com `resolver = "3"`; nenhuma feature dependia da unificação antiga.
- `cargo build --release` sem avisos; `cargo test` com 75 unitários + 1 de integração; `just test` (Rust + `ng build`) passou.
- Smoke test do binário release: `/api/health` 200, `/` 200 (SPA do dist), `POST /api/projects` 201, SIGTERM encerrou com `ScribeRS encerrado`.
- Observação: `cargo fmt --check` ainda acusa diferenças em trechos anteriores à Onda 11 (`compile/mod.rs`), não introduzidas por estas tasks; os arquivos criados/reescritos aqui foram formatados com `rustfmt --edition 2024`.

## Referências

- `Cargo.toml` (raiz)
- Cargo Book — *Resolver v3*
