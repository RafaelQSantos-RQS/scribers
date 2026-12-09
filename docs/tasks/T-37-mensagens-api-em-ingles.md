# T-37 — Mensagens de erro e logs da API em inglês

**Status**: `done`

## Objetivo

Fazer o backend devolver mensagens de erro e escrever logs em inglês, para que a UI em inglês (T-36) não exiba texto em português vindo do `{ "error": ... }`. Status HTTP e formato do corpo não mudam.

## Escopo exato

- Inclui:
  - Todas as mensagens passadas a `ApiError::{bad_request, not_found, conflict, gateway_timeout, internal}` em `routes/`, `compile/`, `files/` e `state.rs` (cerca de 20 hoje).
  - `Display` de `DbError` (`src/db.rs`) e de `FileError` (`src/files/error.rs`) — essas mensagens chegam ao cliente via `error.to_string()`.
  - Strings de `tracing::info!/warn!` em `lib.rs` e `routes/mod.rs`, e as mensagens de `expect()` do bootstrap.
  - Atualizar os testes que afirmam texto de mensagem (`assert!`/`contains`) e os snapshots de corpo de erro, se houver.
- Não inclui:
  - Introduzir códigos estáveis de erro (`code`) ou tradução no cliente — a mensagem em inglês é exibida como veio; um catálogo de erros por código fica para quando existir o segundo idioma.
  - Mudar status HTTP, rotas, payloads de sucesso ou semântica de validação.
  - Traduzir comentários (T-34) ou documentação.

## Pré-requisitos / dependências

- T-34 — comentários já em inglês (evita conflito no mesmo arquivo).

## Critério de pronto

- [x] `grep -rnE '"(erro|projeto|arquivo|nome|id|página|artefato|compilação|multipart|campo|rota|repositório|tarefa|servindo|iniciado|encerrado|não|inválid)' apps/server/src --include=*.rs | grep -v "^.*//"` não encontra string de mensagem em português.
- [x] `ApiError` continua serializando `{ "error": "<message>" }` com o mesmo status por caso (400/404/409/500), verificado pelos testes existentes de cada rota.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa (mesma contagem de testes, apenas textos ajustados).
- [x] `cargo clippy --all-targets --manifest-path apps/server/Cargo.toml` sem avisos.
- [x] Smoke manual: `POST /api/projects` com nome vazio responde 400 e corpo em inglês; `GET /api/projects/<id-inexistente>` responde 404 com `{"error":"project not found"}`.

## Notas

- Regra de CLI: não se aplica — é edição de literais em arquivos existentes.
- Motivo de não usar códigos agora: o usuário pediu explicitamente para não trazer a complexidade de múltiplos idiomas ainda; texto em inglês resolve a consistência com T-36 com uma mudança local. Quando o segundo catálogo entrar, `ApiError` passa a carregar `code` + `params` e o frontend traduz.
- `tracing` em inglês também é padrão de operação (logs são lidos por ferramentas, não pelo usuário final).
- Cuidado com mensagens que interpolam detalhe técnico (`format!("...: {error}")`): traduzir só a parte fixa e manter o erro original do sistema.
- Convenção de estilo: seguir o padrão `Display` do Rust — frases em minúscula e sem ponto final (ex.: `"project not found"`, `"invalid project name"`, `"database error: ..."`).

## Referências

- `apps/server/src/error.rs`, `apps/server/src/db.rs`, `apps/server/src/files/error.rs`
- `apps/server/src/routes/*.rs`, `apps/server/src/compile/mod.rs`, `apps/server/src/lib.rs`
