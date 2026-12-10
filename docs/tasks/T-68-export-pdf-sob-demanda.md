# T-68 — Exportar PDF sob demanda aplicando as opções

**Status**: `done`  
**Dependências**: T-67  
**App**: `apps/server`  
**Estimativa**: 4h (3–6h)

## Objetivo

Fazer o handler `/pdf` gerar o PDF a partir do documento já compilado, com as opções escolhidas, em vez de servir bytes fixos gerados no compile. Erros de conformidade do Typst (incluindo PDF/UA-1) devem chegar ao cliente como 400 com a mensagem do validador.

## Escopo exato

- Inclui:
  - `apps/server/src/compile/engine.rs`: separar "compilar documento" de "exportar PDF"; expor uma função que recebe `&PagedDocument` e `PdfExportOptions` e chama `typst_pdf::pdf` com `PdfOptions` montado (`page_ranges`, `standards` via `PdfStandards::new`, `tagged`).
  - `apps/server/src/compile/mod.rs`: `Artifact` passa a guardar o `PagedDocument` (em `Arc`) junto das PNGs; detectar falha de compilação pelo resultado do Typst, não por `pdf.is_empty()`; adicionar método de export do cache que roda `typst_pdf::pdf` em `spawn_blocking`.
  - `apps/server/src/routes/compile.rs`: chamar esse método e mapear `SourceResult::Err` para 400 usando `join_messages` (torná-la `pub(crate)` em `engine.rs`).
  - `apps/server/src/compile/tests.rs`: PDF gerado com `pages=2` tem menos páginas que o documento; `PdfStandard::Ua_1` falha com mensagem de validação quando o documento não tem `lang` (teste pequeno, sem depender de codec externo).
- Não inclui:
  - Contrato/parser das opções (T-67).
  - Fallback de título (T-69).
  - Mudanças na UI.

## Critérios de aceite

- [x] `GET .../pdf?generation=N` sem opções continua devolvendo o mesmo PDF de antes (todas as páginas, tagged).
- [x] `pages` reduz as páginas do PDF; `standard=2.0` altera a versão do PDF; `accessible=true` aplica `Ua_1`.
- [x] Erro de validação do Typst retorna 400 com a mensagem, nunca 500 e nunca um PDF inválido.
- [x] `cargo test -p scribers-server` e `cargo check` passam.

## Notas

- Spike resolvido: `PagedDocument` compila dentro de `spawn_blocking` em `Arc`, logo é `Send + Sync + 'static`. Alternativa de recompilar descartada.
- A validação de `PdfStandards::new` também pode falhar — mapear `HintedStrResult` para `ApiError::bad_request`.
- Memória: o documento completo fica no cache por Projeto; registrar o trade-off nesta seção.

## Referências

- `apps/server/src/compile/engine.rs`, `apps/server/src/compile/mod.rs`
- `apps/server/src/routes/compile.rs`
- `docs/tasks/PLANEJAMENTO-EXPORT-PDF.md` (decisão 1)
