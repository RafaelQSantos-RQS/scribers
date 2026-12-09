# SeaORM 2.0 Migration-first, crate separado e tipos UUID/TIMESTAMP

Adotamos o fluxo **Migration-first** recomendado pelo SeaORM 2.0: o schema do SQLite é definido em Rust com o SeaQuery builder dentro de um crate dedicado (`apps/server/migration`), e as entidades do servidor serão geradas a partir do banco migrado via `sea-orm-cli`.

Decidimos também:
- **Crate de migração separado**: mantém `sea-orm-migration` e o binário de CLI isolados do runtime do servidor (`apps/server`), seguindo o scaffold oficial do `sea-orm-cli migrate init`.
- **`UUID` e `TIMESTAMP` (`DateTimeUtc`)**: substituem strings genéricas e epoch millis em `TEXT` do `rusqlite` legado, alinhando o schema às convenções do SeaORM 2.0 desde o zero.

_Considered Options_: manter `CREATE TABLE IF NOT EXISTS` manual no `rusqlite` ou escrever entidades à mão antes das migrações — rejeitado porque duplica a fonte de verdade do schema e perde a rastreabilidade de versões em `seaql_migrations`.
