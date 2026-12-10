# T-69 — Título do Documento para PDF/UA-1

**Status**: `done`  
**Dependências**: T-68  
**App**: `apps/server`  
**Estimativa**: 2h (1–3h)

## Objetivo

Garantir que todo Documento exportado tenha título, requisito do PDF/UA-1, sem obrigar o usuário a escrever `#set document(title: ...)`. Quando o fonte não define título, usar o nome do **Projeto**.

## Escopo exato

- Inclui:
  - `apps/server/src/routes/mod.rs`: `ensure_project` (ou helper equivalente) passa a devolver o Projeto encontrado; ajustar o único outro chamador em `routes/files.rs` para descartar o retorno.
  - `apps/server/src/routes/compile.rs`: obter o nome do Projeto e repassá-lo ao cache/compilação.
  - `apps/server/src/compile/mod.rs` e `engine.rs`: `compile_project(root, fallback_title)` aplica `document.info_mut().title = Some(name.into())` somente quando `info.title` for `None`.
  - `apps/server/src/compile/tests.rs`: documento sem `#set document(title: ...)` recebe o fallback; documento com título explícito mantém o título do fonte; PDF/UA-1 com fallback passa a validação de título.
- Não inclui:
  - Campo de título na UI.
  - Alterar o título quando o usuário já o definiu no Typst.

## Critérios de aceite

- [x] Título explícito no `.typ` sobrevive ao fallback.
- [x] Sem título no `.typ`, o PDF traz o nome do Projeto como título.
- [x] `accessible=true` com documento sem título não falha por "missing title".
- [x] `cargo test -p scribers-server` passa.

## Notas

- Regra de CLI: edição em arquivos já existentes; não se aplica scaffold.
- O nome vem do banco (SeaORM), nunca do query param do cliente.
- O validador UA-1 também pode exigir `lang`, alt text e estrutura de títulos — isso é responsabilidade do documento, não desta task; a mensagem do Typst é surfada pela T-68.

## Referências

- `apps/server/src/routes/mod.rs` (`ensure_project`), `apps/server/src/routes/compile.rs`
- `apps/server/src/compile/engine.rs`, `apps/server/src/compile/mod.rs`
- `typst-library-0.15.1::model::DocumentInfo`, `typst-layout-0.15.1::PagedDocument::info_mut`
