# T-22 — Store de arquivos: efeitos colaterais, exclusão de projeto e I/O bloqueante

**Status**: `done`

## Objetivo

Eliminar efeitos colaterais implícitos no `FileStore` e corrigir a ordem de exclusão de Projeto, para que leituras não criem arquivos e uma falha de disco não deixe metadados órfãos.

## Escopo exato

- Inclui:
  - `FileStore::new` deixa de criar `main.typ` ao abrir um Projeto; a criação do Arquivo principal passa a ser explícita (ex.: `ensure_main()`/`init()` chamado apenas na criação do Projeto).
  - `GET /api/projects/{id}/files` (e qualquer leitura) não recria pastas nem `main.typ` como efeito de navegação.
  - Exclusão de Projeto: remover a linha do banco primeiro e só então apagar a pasta, ou tratar `NotFound` da pasta como sucesso; pasta ausente não pode mais gerar erro depois de a linha ser apagada.
  - I/O de disco nos handlers async passa por `tokio::task::spawn_blocking` (ou equivalente), sem bloquear o runtime Tokio.
- Não inclui: trocar `std::fs` por uma crate nova de filesystem assíncrono, alterar o formato de armazenamento, mudar contratos HTTP além do necessário para os casos acima.

## Pré-requisitos / dependências

- T-04 — Store de arquivos no disco.
- T-05 — API de Projetos.
- T-06 — API de Arquivos de origem.

## Critério de pronto

- [x] `GET /api/projects/{id}/files` em Projeto existente cuja pasta sumiu retorna 404/erro coerente e **não** recria a pasta nem `main.typ`.
- [x] Criar Projeto continua gerando `main.typ` com o conteúdo inicial.
- [x] Excluir Projeto com pasta já removida retorna 204 e remove a linha do banco.
- [x] Excluir Projeto com falha de remoção de pasta mantém estado consistente (linha só é removida quando a pasta foi apagada ou já não existia).
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa, com teste cobrindo cada caso acima.
- [x] Nenhum handler async executa `std::fs` diretamente fora de `spawn_blocking`.

## Notas

- Origem: auditoria de padrões de projeto em Rust solicitada pelo usuário.
- P1-1 — `store_for` chama `FileStore::new`, que faz `create_dir_all` e escreve `main.typ` (`routes_files.rs:58-69`, `files.rs:62-80`); um GET tem efeito de escrita.
- P1-2 — exclusão apaga a pasta antes da linha (`routes_projects.rs:94-97`) e falha se a pasta já não existir.
- P2 — `FileStore::new` com efeito colateral e I/O bloqueante dentro de handlers async.

### Execução

- `FileStore::new` foi dividido: `open` apenas valida o id e calcula o caminho (zero I/O) e `create` é o único ponto que cria a pasta e o `main.typ` inicial. `store_for` usa `open` + `exists()` e devolve 404 quando a pasta sumiu.
- `DELETE /api/projects/{id}` remove a pasta antes da linha, tratando `NotFound` da pasta como sucesso; qualquer outro erro de remoção retorna 500 e a linha permanece.
- Novo helper `state::blocking` roda `std::fs`/SQLite em `spawn_blocking`; todos os handlers de `routes_files` e a criação/exclusão em `routes_projects` passaram a usá-lo.
- Testes adicionados: `open_does_not_create_directory_or_main_typ`, `create_makes_directory_and_main_typ_available`, `list_does_not_recreate_a_missing_project_directory`, `delete_succeeds_when_project_directory_is_missing`, `delete_keeps_row_when_directory_cannot_be_removed`.
- `cargo test --manifest-path apps/server/Cargo.toml`: 62 testes passando ao final desta task, sem warnings.

## Referências

- `apps/server/src/files.rs`
- `apps/server/src/routes_files.rs`
- `apps/server/src/routes_projects.rs`
- Rust API Guidelines — *C-DOCTYPE*, *C-SEND-SYNC*
- `docs/adr/0002-sqlite-para-metadados-arquivos-no-disco.md`
