# T-29 — Testes unitários volumosos em arquivo próprio

**Status**: `done`

## Objetivo

Devolver aos arquivos de produção uma responsabilidade só: os testes de rota e de store somam mais linhas que o código que verificam e dominam `routes_files.rs` (654 linhas, ~420 de teste) e `files.rs` (514, ~270 de teste).

## Escopo exato

- Inclui:
  - Mover o `mod tests` de `routes/files.rs`, `routes/projects.rs`, `routes/compile.rs`, `files/mod.rs` e `compile/mod.rs` para `<módulo>/tests.rs`, declarado com `#[cfg(test)] mod tests;`.
  - Manter os testes pequenos (`config.rs`, `db.rs`, `compile/engine.rs`, `routes/mod.rs`) onde estão.
  - Preservar nomes e asserções dos testes existentes.
- Não inclui:
  - Reescrever asserções ou trocar o cliente HTTP de teste (T-32).
  - Criar testes novos.

## Pré-requisitos / dependências

- T-27 — os diretórios de módulo precisam existir.
- T-28 — os testes passam a usar os helpers compartilhados; mover depois evita conflito.

## Critério de pronto

- [x] Nenhum arquivo de produção do servidor passa de ~300 linhas.
- [x] Cada `tests.rs` é declarado no módulo pai com `#[cfg(test)]`.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa com o mesmo número de testes.

## Notas

- Origem: auditoria de organização de módulos.
- O padrão `foo.rs` + `foo/tests.rs` é o idiomático para submódulo de teste sem transformar `foo.rs` em diretório completo.

### Execução

- `routes/files/tests.rs` (431), `routes/projects/tests.rs` (309), `routes/compile/tests.rs` (226), `files/tests.rs` (267), `compile/tests.rs` (201); cada módulo pai declara `#[cfg(test)] mod tests;`.
- Produção resultante: `routes/files.rs` 224 linhas (antes 654), `routes/projects.rs` 110 (434), `routes/compile.rs` 87 (314), `files/mod.rs` 175 (514), `compile/mod.rs` 190 (393).
- `config.rs`, `db.rs`, `compile/engine.rs` e `routes/mod.rs` mantiveram os testes inline por serem pequenos.
- `cargo test`: 75 unitários + 1 de integração — mesmo conjunto de casos, nenhuma asserção alterada.

## Referências

- `apps/server/src/routes/files/tests.rs`
- Rust Book — *Test Organization*
