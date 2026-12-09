# T-38 — SeaORM: crate de migração e migração inicial

**Status**: `done`

## Objetivo

Preparar a adoção do SeaORM 2.0 sem tocar no runtime: instalar a CLI 2.x, criar o crate de migrações pelo scaffold oficial e registrar a migração inicial da tabela `projects` em Rust (SeaQuery builder), partindo de um banco limpo do zero. Nenhuma linha de `apps/server/src` muda nesta task.

## Escopo exato

- Inclui:
  - `cargo install sea-orm-cli --version 2.0.4 --force` — a versão instalada hoje é `1.1.20` e não conhece o formato de entidade nem as opções da 2.0.
  - `sea-orm-cli migrate init -d apps/server/migration` (scaffold oficial: `Cargo.toml`, `src/lib.rs`, `src/main.rs`, `README.md` e uma migração de exemplo).
  - Ajustar as features do crate gerado para SQLite: `sea-orm-migration` com `sqlx-sqlite` e `runtime-tokio` (remover drivers MySQL/Postgres/TLS que o scaffold trouxer, via `cargo remove`/`cargo add` dentro de `apps/server/migration`).
  - Substituir a migração de exemplo por `m20261208_000001_create_projects.rs` usando o SeaQuery builder do `sea-orm-migration` (`Table::create()`, `ColumnDef`) criando:
    `projects` com `uuid(Projects::Id).primary_key()`, `string(Projects::Name)`, `timestamp_with_time_zone(Projects::CreatedAt)` e `timestamp_with_time_zone(Projects::UpdatedAt)`, além de `down` com `Table::drop().table(Projects::Table)`.
  - Registrar o crate em `Cargo.toml` da raiz (`members = ["apps/server", "apps/server/migration"]`).
  - Atualizar `docs/adr/` com um ADR curto: por que SeaORM 2.0 (`Migration-first` recomendado pelo ORM), por que migração separada em Rust, por que `UUID` e `TIMESTAMP` (`DateTimeUtc`).
- Não inclui:
  - Adicionar `sea-orm` ao crate do servidor, gerar entidades, reescrever `db.rs` ou trocar rotas (T-39).
  - Migração de dados ou compatibilidade com o banco legado de `rusqlite` — os dados atuais em `data/` são descartáveis e serão recriados do zero.
  - Criar índices novos (a tabela atual não tem).

## Pré-requisitos / dependências

- T-33 — configuração do workspace em dia.

## Critério de pronto

- [x] `sea-orm-cli --version` reporta `2.0.4`.
- [x] `apps/server/migration` existe e é membro do workspace; `cargo check -p migration` passa.
- [x] `sea-orm-cli migrate up -d apps/server/migration -u sqlite:///tmp/scribers-migrate/schema.db` (arquivo inexistente, diretório criado antes) termina com sucesso.
- [x] Repetir o comando acima é no-op (nenhuma migração pendente) e `sea-orm-cli migrate status -d apps/server/migration -u sqlite:///tmp/scribers-migrate/schema.db` mostra a migração aplicada.
- [x] O banco gerado tem `projects` com as colunas `id`, `name`, `created_at`, `updated_at` e a tabela de controle `seaql_migrations` (`sqlite3 /tmp/scribers-migrate/schema.db ".schema"`).
- [x] `sea-orm-cli migrate down -d apps/server/migration -u sqlite:///tmp/scribers-migrate/schema.db` remove a tabela `projects`, e um novo `up` a recria com sucesso.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` e `cargo clippy --all-targets` continuam passando sem alterações (o crate do servidor não foi tocado).
- [x] ADR criado em `docs/adr/` e indexado no `README.md` se ele listar ADRs.

## Notas

- Regra de CLI: scaffold e geração pelo `sea-orm-cli`/`cargo`; a edição do `Cargo.toml` da raiz para incluir o membro do workspace é manual porque o Cargo não tem comando para isso (justificativa registrada aqui). O conteúdo da migração é lógica de negócio dentro de arquivo gerado.
- Banco partindo do zero: como os dados locais atuais em `data/` são descartáveis, não há necessidade de `CREATE TABLE IF NOT EXISTS` para compatibilidade retroativa com `rusqlite`, nem de manter timestamps em `TEXT` epoch millis — a migração já nasce idiomática com `Table::create()` e `TIMESTAMP`.
- O crate gerado vem como pacote `migration`; manter o nome (é local ao workspace e o `sea-orm-cli` depende do `manifest-path`).
- `sea-orm-cli migrate init` cria uma migração de exemplo (`create_table`); ela deve ser removida da lista `migrations()` em `src/lib.rs`, não apenas apagada do disco.
- Evidências (T-38):
  - `sea-orm-cli --version` → `sea-orm-cli 2.0.4`.
  - `cargo check -p migration` passou sem avisos.
  - `sea-orm-cli migrate up -d apps/server/migration -u "sqlite:///tmp/scribers-migrate/schema.db?mode=rwc"` aplicou `m20261208_000001_create_projects` (nota: `sqlx-sqlite` exige `?mode=rwc` na primeira criação do arquivo); segundo `up` retornou `No pending migrations`; `status` reportou `Applied`.
  - Schema inspecionado via `sqlite3` (Python) mostrou `seaql_migrations` e `projects` (`id`, `name`, `created_at`, `updated_at`).
  - `migrate down` removeu `m20261208_000001_create_projects` e novo `migrate up` recriou `projects` deixando `/tmp/scribers-migrate/schema.db` pronto para T-39.
  - ADR criado em `docs/adr/0004-seaorm-migration-first-e-crate-separado.md` (`README.md` não lista ADRs individuais).

## Referências

- SeaORM 2.0 — *Setting Up Migration*, *Running Migration*, *sea-orm-cli*
- `apps/server/src/db.rs` (schema atual)
- `data/scribers.sqlite3`
