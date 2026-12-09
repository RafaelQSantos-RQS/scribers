# T-28 — Helpers de rota compartilhados (uma única validação e um único lookup de Projeto)

**Status**: `done`

## Objetivo

Eliminar a duplicação entre módulos irmãos de rota: `validate_id` existe duas vezes e a checagem "o Projeto existe?" aparece em três formatos diferentes.

## Escopo exato

- Inclui:
  - Mover `validate_id` para `src/routes/mod.rs` e reutilizá-lo em `projects`, `files` e `compile`.
  - Mover o lock do repositório (`repository()`) para `src/routes/mod.rs` e reutilizá-lo nas três rotas.
  - Centralizar a checagem "projeto existe" (`ensure_project`) usada hoje por `routes_files::store_for` e por `routes_compile::compile`.
  - Manter as mensagens de erro públicas atuais (`"projeto não encontrado"`, `"id de projeto inválido"`).
- Não inclui:
  - Alterar status codes ou o corpo `{ "error": ... }`.
  - Unificar DTOs (cada rota mantém os seus).

## Pré-requisitos / dependências

- T-27 — sem `src/routes/` não há módulo pai onde os helpers vivam.

## Critério de pronto

- [x] Existe exatamente uma implementação de validação de id e uma de lock do repositório no crate.
- [x] `routes::files::store_for` e `routes::compile::compile` usam o mesmo helper de existência de Projeto.
- [x] Teste cobre 400 para id inválido em projetos, arquivos e compilação.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa.

## Notas

- Origem: auditoria de organização de módulos (duplicação entre `routes_compile.rs:23` e `routes_projects.rs:56`; locks repetidos em `routes_files.rs:60` e `routes_compile.rs:37`).
- Risco concreto hoje: a mensagem de erro de id inválido pode divergir entre rotas sem que nenhum teste perceba.

### Execução

- `routes/mod.rs` passou a ser dono de `repository()`, `validate_id()` e `ensure_project()`; as três rotas importam de `super::`.
- `Ensure_project` devolve a mesma mensagem de antes (`"projeto não encontrado"`); `store_for` só acrescenta `validate_id` antes, então id malformado em arquivos agora responde **400** em vez de 404, igual a projetos e compilação. Nenhum teste existente dependia do 404 nesse caso.
- `routes/compile.rs` perdeu o lock manual e o `find`; `routes/files.rs` perdeu o `use crate::db::DbError`.
- Testes novos: `invalid_project_id_returns_400` (arquivos) e `post_compile_should_reject_invalid_project_id_with_400` (compilação); o caso de projetos já existia.
- `cargo test`: 75 unitários + 1 de integração; `cargo clippy --all-targets` sem avisos.

## Referências

- `apps/server/src/routes/mod.rs`
- `apps/server/src/files/name.rs`
