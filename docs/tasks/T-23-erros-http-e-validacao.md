# T-23 — Semântica de erros HTTP e validação única

**Status**: `done`

## Objetivo

Fazer os erros da API refletirem o motivo real (409 para conflito, sem vazar 500) e centralizar a validação de id/nome.

## Escopo exato

- Inclui:
  - Renomear arquivo para um nome já existente retorna **409 Conflict** (hoje cai em `internal`/500). Mapear `ErrorKind::AlreadyExists` explicitamente em `FileError`/`ApiError`.
  - Mapear `FileError` por variante em vez de `other => internal`, garantindo que erro de validação nunca vire 500.
  - Unificar `validate_id`/`validate_project_id` duplicados (`routes_projects.rs:46`, `routes_compile.rs:23`, `files.rs:175`) em um único ponto reutilizado.
  - Tipar as respostas que hoje são `serde_json::Value` (`CreateProjectRequest`, `project_json`) em structs com `serde`, preservando o JSON atual.
- Não inclui: `thiserror`/`color-eyre` como dependência nova sem necessidade, mudar o formato do corpo de erro (`{ "error": ... }`), autenticação.

## Pré-requisitos / dependências

- T-05 — API de Projetos.
- T-06 — API de Arquivos de origem.
- T-22 — mantém as mesmas rotas; pode ser feito em paralelo, mas conflita em `files.rs`/`routes_files.rs`.

## Critério de pronto

- [x] `PATCH`/rename para nome existente retorna 409 com mensagem clara; teste cobre o caso.
- [x] Nenhum erro de validação de id ou nome resulta em 500; teste cobre id inválido e nome inválido.
- [x] Existe uma única função de validação de id usada por projetos, arquivos e compilação.
- [x] DTOs de requisição/resposta são structs tipadas; o JSON público permanece compatível (testes existentes passam).
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa.

## Notas

- Origem: auditoria de padrões de projeto em Rust solicitada pelo usuário.
- P1-3 — rename de destino existente vira 500 (`files.rs:140-145`, `error.rs:55`).
- P2 — validação duplicada em três módulos (`routes_projects.rs:46`, `routes_compile.rs:23`, `files.rs:175`); erros montados à mão e `ApiError` achatado vazando 500; DTOs como `Value`.

### Execução

- `FileError::AlreadyExists` substitui o `io::Error` sintético do rename e é mapeado para `ApiError::conflict` (409).
- `From<FileError> for ApiError` agora cobre todas as variantes explicitamente; `Io` continua 500 e nenhum erro de validação cai no braço genérico.
- `files::validate_project_id` virou `pub` e é a única implementação de validação de id; `routes_projects` e `routes_compile` apenas traduzem para 400.
- `routes_projects` abandonou `serde_json::Value`: `ProjectDto` (Serialize) preserva os campos `id`, `name`, `created_at`, `updated_at`.
- Testes adicionados: `rename_to_existing_name_returns_already_exists` (store) e `rename_to_existing_name_returns_409` (rota).
- `cargo test --manifest-path apps/server/Cargo.toml`: 64 testes passando ao final desta task.

## Referências

- `apps/server/src/error.rs`
- `apps/server/src/files.rs`
- `apps/server/src/routes_projects.rs`
- `apps/server/src/routes_compile.rs`
- Rust API Guidelines — *C-GOOD-ERR*
