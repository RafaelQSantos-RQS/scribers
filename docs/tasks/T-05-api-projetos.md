# T-05 — API de Projetos

**Status**: `done`

## Objetivo

Expor criação, listagem, abertura e exclusão de **Projetos** por HTTP, coordenando SQLite e o store de arquivos.

## Escopo exato

- Inclui: `GET /api/projects` (lista), `POST /api/projects` com `{ "name": string }` (cria registro e pasta com `main.typ`), `GET /api/projects/:id` (abre/retorna metadados), `DELETE /api/projects/:id` (apaga registro e pasta inteira); erros `400` para nome inválido e `404` para id inexistente.
- Não inclui: renomear projeto, confirmação no backend (a confirmação é UI, T-12), autenticação, paginação, ordenação configurável.

## Pré-requisitos / dependências

- T-03 — repositório SQLite.
- T-04 — store de arquivos no disco.

## Critério de pronto

- [ ] Teste de integração usando servidor em porta efêmera: `POST` cria projeto, `GET` lista o projeto, `DELETE` remove registro e a pasta correspondente some do disco.
- [ ] `DELETE` de id inexistente retorna `404`.
- [ ] `POST` com nome vazio retorna `400` e não cria nem registro nem pasta.

## Notas

- A confirmação de exclusão com o nome do projeto pertence à task T-12; aqui a operação é definitiva.
- Verificado em 2026-12-08: 9 testes próprios passam; `cargo test -p scribers-server` fecha com 49 testes verdes. Na integração com a SPA (T-20) o fallback de API do axum 0.8 teve de usar `/api/{*rest}`, não `/api/*rest`.

## Referências

- `GLOSSARY.md` — **Projeto**
- `docs/adr/0002-sqlite-para-metadados-arquivos-no-disco.md`
- `docs/adr/0003-sem-autenticacao-apenas-localhost.md`
