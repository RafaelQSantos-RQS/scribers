# T-39 — Repositório de Projetos assíncrono com SeaORM

**Status**: `done`

## Objetivo

Substituir `rusqlite` + `Arc<Mutex<ProjectRepository>>` por SeaORM 2.0 assíncrono completo, com entidade gerada no formato `dense` (`#[sea_orm::model]`) pela CLI e migrações em Rust rodando no boot. Fim do `Mutex` compartilhado e do I/O de banco em `spawn_blocking`.

## Escopo exato

- Inclui:
  - `cargo add sea-orm@2 --features sqlx-sqlite,runtime-tokio,macros,with-uuid,with-chrono` e `cargo add sea-orm-migration@2 --features sqlx-sqlite,runtime-tokio` em `apps/server`, além da dependência local `migration = { path = "migration" }` em `apps/server/Cargo.toml`; `cargo remove rusqlite`.
  - Gerar entidades da tabela migrada no formato do SeaORM 2.0: `sea-orm-cli generate entity -u sqlite:///tmp/scribers-migrate/schema.db -o apps/server/src/entities --entity-format dense --with-prelude none` → `entities/mod.rs` + `entities/projects.rs`; declarar `mod entities;` em `lib.rs`.
  - `src/db.rs`: `ProjectRepository { db: DatabaseConnection }`
    - `pub(crate) async fn new(data_dir) -> Result<Self, DbError>`: cria o diretório (`tokio::fs::create_dir_all`), resolve caminho absoluto (`std::path::absolute`) para montar `sqlite://<caminho absoluto>?mode=rwc` com `busy_timeout` e `journal_mode = WAL`, e roda `migration::Migrator::up(&db, None).await`.
    - `create/list/find/delete` assíncronos via `Entity::insert/find/delete`; `id` tipado como `Uuid` (`Uuid::new_v4()` no `create`), timestamps como `DateTimeUtc` (`Utc::now()`), `list` ordenado por `updated_at DESC, id DESC`, `find`/`delete` mantêm `NotFound` e o `bool` de linhas afetadas.
    - `Project` (ou a conversão para DTO na rota) expõe `id` como string UUID e `created_at`/`updated_at` em ISO-8601 (`to_rfc3339()`) mantendo o contrato JSON como string.
    - `DbError` continua com `InvalidName`/`NotFound`/`Io(std::io::Error)`, mas o braço técnico de banco passa a ser `Db(sea_orm::DbErr)` (com `From<DbErr>`).
  - `src/state.rs`: `repo: ProjectRepository` direto (o `DatabaseConnection` já é `Clone`); remover `Arc<Mutex<_>>`; `blocking` fica só para I/O de disco.
  - `src/routes/mod.rs`: remover `repository()`; `ensure_project()` vira `async` (recebendo/validando `Uuid`); o `impl From<DbError> for ApiError` (400/404/500) é preservado.
  - `src/routes/projects.rs` (e rotas de arquivos/compilação que recebem `id` de projeto): usar `Uuid` (via `Path<Uuid>` ou parse com `400 Bad Request` para UUID inválido) e `await` no repositório; atualizar testes de 404 para usar `Uuid::new_v4()`. No `create`, inserir a linha, criar a pasta (`blocking`, como hoje) e, se a pasta falhar, excluir a linha com `await` antes de devolver o erro; no `remove`, a ordem (pasta → linha) e o `forget` do cache continuam iguais.
  - `src/lib.rs`: `pub async fn app(...)` roda as migrações; `run()` dá `await` em `app()`; `tests/health.rs` vira `#[tokio::test]` com `app(dir).await`; testes de `db.rs` viram `#[tokio::test]` e fecham a pool antes de remover o diretório temporário.
  - Manter em inglês todas as mensagens e logs já traduzidos em T-37, inclusive as novas do braço `Db(sea_orm::DbErr)` e as linhas reescritas de `routes/projects.rs`.
  - Atualizar o ADR 0002 (ou o novo ADR de T-38) e o `README.md` se citarem `rusqlite`.
- Não inclui:
  - Novas tabelas, colunas ou endpoints; mudança de formato JSON no frontend (`created_at`/`updated_at` continuam strings, agora ISO-8601).
  - Migrar o `FileStore` para `tokio::fs` — o store de arquivos continua síncrono em `spawn_blocking`.
  - Compatibilidade com o banco legado de `rusqlite` (apagar `data/` local antes do primeiro boot).
  - Trocas de driver (Postgres/MySQL) ou pool tuning além de WAL/busy_timeout.

## Pré-requisitos / dependências

- T-38 — crate de migração e entidade gerável.

## Critério de pronto

- [x] `cargo tree -p scribers-server -e normal | grep rusqlite` não retorna nada.
- [x] Nenhum `Mutex`, `Arc<Mutex` ou `repo.lock()` em `apps/server/src`; `spawn_blocking` só aparece em torno de `FileStore`/disco.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa com a mesma cobertura de antes (75 unitários + 1 de integração; contagem pode crescer se algum teste de migração for adicionado).
- [x] `cargo clippy --all-targets --manifest-path apps/server/Cargo.toml` sem avisos e `cargo build --release` sem avisos.
- [x] O grep de T-37 para strings de mensagem em português em `apps/server/src` continua vazio depois da reescrita.
- [x] `just test` passa (Rust + `ng build`).
- [x] Smoke no binário release com `SCRIBERS_DATA_DIR` em diretório novo (e após limpar `data/` antigo): `/api/health` 200; `POST /api/projects` 201; `GET /api/projects` lista o projeto; reiniciar o processo mantém o projeto; `SIGTERM` encerra com log de shutdown.
- [x] Nenhum arquivo temporário de teste sobra em `/tmp` (as pools são fechadas antes do `remove_dir_all`).

## Notas

- Regra de CLI: `cargo add`/`cargo remove` para dependências e `sea-orm-cli generate entity` para a entidade. A reescrita de `db.rs`, `state.rs`, `routes/projects.rs` e `lib.rs` é lógica dentro de arquivos existentes — justificativa de edição manual.
- Por que `async fn app()`: rodar migrações exige `await`. Isso muda a assinatura pública mínima de T-31; os testes de integração são o único consumidor externo e são atualizados junto.
- Por que não `Arc<Mutex<...>>`: `DatabaseConnection` é `Clone + Send + Sync` e tem pool interna. Manter o `Mutex` serializaria o pool e não traria ganho.
- Esta task reescreve arquivos que T-37 acabou de traduzir. Se as duas rodarem em worktrees separadas, integre T-37 primeiro e revise o diff para não reintroduzir mensagens em português.
- `create` tem duas operações (linha + pasta) que não são atômicas: a compensação atual (apagar a linha) é preservada; não introduzir transação com disco.
- SQLite + WAL evita `database is locked` quando a leitura concorrente coincide com um `INSERT`; `busy_timeout` cobre o resto. Não é preciso pool com mais de poucas conexões para uso local.
- Evidências T-39: `cargo test --manifest-path apps/server/Cargo.toml` (75 unit + 1 integration), `cargo clippy --all-targets -- -D warnings`, `cargo build --release`, e `just test` passaram sem avisos. Smoke no binário release com `SCRIBERS_DATA_DIR` temporário validou `/api/health` 200, `POST /api/projects` 201, `GET /api/projects` persistido após reinício e shutdown com `SIGTERM` (`ScribeRS stopped`).

## Referências

- `apps/server/src/db.rs`, `state.rs`, `lib.rs`, `routes/projects.rs`
- `apps/server/migration` (T-38)
- SeaORM 2.0 — *Database Connection*, *Entity*, *Query*, *Migration*
