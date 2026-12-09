# T-03 — Persistência SQLite de metadados de Projetos

**Status**: `done`

## Objetivo

Persistir a identidade e os metadados dos **Projetos** em SQLite, sem guardar conteúdo de arquivos.

## Escopo exato

- Inclui: tabela `projects (id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`; migração idempotente na inicialização; repositório com `create`, `list`, `find`, `delete`; id UUID v4 gerado na criação; nome não vazio validado na fronteira do repositório; `rusqlite` adicionado com `cargo add rusqlite --features bundled`.
- Não inclui: tabela de arquivos, BLOBs, conteúdo de **Arquivos de origem**, sequelização de renome de projeto (fora do MVP), connection pool assíncrono.

## Pré-requisitos / dependências

- T-02 — configuração do diretório de dados e estrutura de erro.

## Critério de pronto

- [ ] `cargo test -p scribers-server` passa com teste em diretório temporário: criar dois projetos, listar os dois, deletar um, listar só o restante.
- [ ] `find` de um id inexistente retorna "não encontrado" (não pânico).
- [ ] Reabrir o banco no mesmo diretório preserva os registros.
- [ ] Nenhuma coluna da tabela armazena texto de arquivo.
- [ ] Toda dependência nova entrou via `cargo add`; nenhuma versão/feature foi escrita à mão.

## Notas

- Exceções manuais só são permitidas quando não houver `cargo add` equivalente; registrar aqui o comando ausente e o motivo.
- Verificado em 2026-12-08: `ProjectRepository` em `apps/server/src/db.rs` com `create/list/find/delete`, UUID v4, timestamps em epoch-millis e tabela idempotente; `rusqlite 0.43` e `uuid 1.29.3` adicionados via `cargo add`; `cargo test -p scribers-server` passa com 23 testes no total (5 novos de `db::`).

## Referências

- `GLOSSARY.md` — **Projeto**
- `docs/adr/0002-sqlite-para-metadados-arquivos-no-disco.md`
