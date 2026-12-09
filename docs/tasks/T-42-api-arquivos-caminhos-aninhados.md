# T-42 — API de arquivos e pastas com caminhos aninhados

**Status**: `done`

## Objetivo

Atualizar os endpoints de `/api/projects/{id}/files` em `apps/server` para operar sobre caminhos relativos com subpastas, expor criação de pastas, liberar upload de qualquer extensão e validar compilação Typst referenciando arquivos em subpastas.

## Escopo exato

- Inclui:
  - `apps/server/src/routes/files.rs`:
    - Ajustar `FileDto.kind` para `"folder" | "typ" | "image" | "file"`, onde `FileDto.name` é o caminho relativo POSIX a partir da raiz do projeto.
    - Ajustar rotas para suportar caminhos aninhados (com `/`) sem colidir com `/files/upload` ou `/folders`:
      - `GET /api/projects/{id}/files` (lista pastas e arquivos)
      - `POST /api/projects/{id}/files` (`{ name }` — cria arquivo de qualquer extensão)
      - `POST /api/projects/{id}/folders` (`{ name }` — cria pasta)
      - `POST /api/projects/{id}/files/upload` (aceita qualquer extensão válida no multipart e campo opcional `folder` para destino em subpasta; `FileDto.kind` calculado por `kind_for`)
      - `GET / PUT / PATCH / DELETE` em `/api/projects/{id}/files/item/{*path}` (ou rota equivalente sem ambiguidade com `/files/upload`), preservando status HTTP (`200`, `201`, `204`, `400`, `404`, `409`).
    - Na leitura (`GET`), responder `text/plain; charset=utf-8` para UTF-8 válido e `application/octet-stream` para conteúdo binário.
  - `apps/server/src/routes/files/tests.rs` e `apps/server/src/compile/tests.rs`:
    - Testes `tower::ServiceExt::oneshot` cobrindo criação de pasta, upload em subpasta com extensão não-imagem (ex.: `.bib` / `.ttf`), leitura/escrita/rename/exclusão recursiva em subpastas e bloqueio de path traversal.
    - Teste de compilação Typst referenciando arquivo em subpasta (ex.: `#import "chapters/intro.typ": *` e diagnóstico apontando `chapters/intro.typ`).
- Não inclui:
  - Alterações no frontend Angular (T-43 e T-44).

## Pré-requisitos / dependências

- T-41 — `FileStore` com suporte a subpastas e extensões arbitrárias.

## Critério de pronto

- [x] Rotas de arquivos e pastas funcionam com caminhos aninhados (ex.: `chapters/intro.typ`) e upload de qualquer extensão.
- [x] Compilação Typst resolve imports/recursos em subpastas e retorna o caminho relativo nos diagnósticos.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` e `cargo clippy --all-targets --manifest-path apps/server/Cargo.toml` passam sem avisos.

## Notas

- Regra de CLI: não se aplica (evolução de rotas Axum existentes).
- No Axum 0.8, usar wildcard `{*path}` em sub-rota dedicada (`/files/item/{*path}`) evita qualquer ambiguidade com `/files/upload`.
- Evidências: `cargo test --manifest-path apps/server/Cargo.toml` (80 unit tests + 1 integration test passando) e `cargo clippy --all-targets --manifest-path apps/server/Cargo.toml` sem novos avisos.

## Referências

- `apps/server/src/routes/files.rs`, `apps/server/src/routes/files/tests.rs`
- `apps/server/src/compile/engine.rs`, `apps/server/src/compile/tests.rs`
