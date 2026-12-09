# T-27 — Módulos por domínio: `routes/`, `compile/` e `files/`

**Status**: `done`

## Objetivo

Trocar a lista plana de módulos com prefixo técnico (`routes_projects`, `routes_files`, `routes_compile`) por diretórios de domínio, como o Rust Book e a API Guidelines pressupõem: módulo = domínio, não camada com nome prefixado.

## Escopo exato

- Inclui:
  - `src/routes.rs` → `src/routes/mod.rs`; `src/routes_projects.rs` → `src/routes/projects.rs`; `src/routes_files.rs` → `src/routes/files.rs`; `src/routes_compile.rs` → `src/routes/compile.rs`.
  - `src/compiler.rs` → `src/compile/engine.rs` e `src/compile_service.rs` → `src/compile/mod.rs` (motor Typst e orquestração/cache no mesmo domínio).
  - `src/files.rs` → `src/files/mod.rs`, com a validação de nomes/ids em `src/files/name.rs` e `FileError` em `src/files/error.rs`.
  - Atualizar todos os `use crate::...` afetados e o `lib.rs`.
- Não inclui:
  - Mudar nomes de tipos/funções públicas, rotas HTTP, corpos de resposta ou qualquer lógica.
  - Deduplicar helpers (T-28), remapear erros (T-30) ou mexer em visibilidade (T-31).

## Pré-requisitos / dependências

- T-22…T-26 — estado atual dos módulos.

## Critério de pronto

- [x] Não existe nenhum arquivo `src/routes_*.rs`; o roteador vive em `src/routes/`.
- [x] `src/files/name.rs` contém `validate_project_id`/`validate_name`/`kind_for`; `src/files/error.rs` contém `FileError`.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa com o mesmo número de testes de antes da task (73 unitários + 1 de integração).
- [x] `cargo clippy --all-targets --manifest-path apps/server/Cargo.toml` sem avisos.

## Notas

- Origem: auditoria de organização de módulos pedida pelo usuário ("o que as boas práticas do Rust falam sobre `apps/server`").
- Hoje os três arquivos de rota somam 1.402 linhas e o único vínculo entre eles é o prefixo no nome, o que não dá onde colocar código compartilhado (ver T-28).
- Movimentação feita com `mv`; arquivos do repositório ainda não estão versionados no Git, então não há renome rastreável.

### Execução

- Estrutura final: `routes/{mod,projects,files,compile}.rs`, `compile/{mod,engine}.rs`, `files/{mod,name,error}.rs`.
- `lib.rs` declara só os módulos de topo; `compile` e `routes` declaram os filhos (`mod engine;`, `mod compile; mod files; mod projects;`).
- `files/mod.rs` reexporta `FileError` e `validate_project_id` (públicos) e mantém `kind_for`/`validate_name` como `pub(crate)`.
- Todos os `use crate::compile_service::…` viraram `crate::compile::…`; `crate::compiler` virou `crate::compile::engine`.
- `cargo test`: 73 unitários + 1 de integração passando; `cargo clippy --all-targets` sem avisos.

## Referências

- `apps/server/src/lib.rs`
- Rust Book — *Packages and Crates* / *Modules*
- Rust API Guidelines — *C-STRUCTURE*
