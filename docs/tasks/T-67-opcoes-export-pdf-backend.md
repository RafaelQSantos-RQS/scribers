# T-67 — Contrato e validação das opções de export PDF no backend

**Status**: `done`  
**Dependências**: T-10, T-23  
**App**: `apps/server`  
**Estimativa**: 3h (2–4h)

## Objetivo

Definir o contrato HTTP das opções de export e validá-lo na fronteira da API, antes de qualquer geração de PDF. O endpoint `GET /api/projects/{id}/pdf` passa a aceitar `pages`, `standard`, `accessible` e `tagged` além de `generation`.

## Escopo exato

- Inclui:
  - Novo módulo `apps/server/src/compile/pdf_options.rs` (ou arquivo equivalente dentro de `compile/`) com:
    - `PdfExportOptions { pages: Option<String>, standard: PdfStandardChoice, accessible: bool, tagged: bool }`.
    - `PdfStandardChoice`: `default`, `1.7`, `2.0`, `a-2b`, `a-2u` (serde com `rename` explícito); `ua-1` entra apenas pelo toggle `accessible`.
    - Parser de intervalos no formato `1-3,5,7-` (página única, `A-B`, `A-`, `-B`) para `PageRanges::new(Vec<PageRange>)`; rejeitar vazio, zero, reverso, duplicata e caractere inválido.
    - Validação dos limites contra `CompileOutcome.pages`/`Artifact.pages`: página fora do intervalo → 400.
    - Regra: `accessible = true` implica `tagged = true`; combinações sem faixa de versão em comum (ex.: `2.0` + UA-1, `a-4` + UA-1) → 400. `PdfStandards::new` é a fonte da verdade; delegar a validação a ela em vez de enumerar pares à mão.
  - `apps/server/src/compile/pdf_options.rs`: catálogo `PDF_STANDARDS` com os 16 padrões do Typst + `default`, cada um com `value`, `label` e `unavailableWithUa1` (fonte única para o front-end).
  - `apps/server/src/routes/compile.rs`: `GET /api/pdf-standards` devolve o catálogo; `DocumentQuery` mantém campos planos e valida/repassa as opções para o cache. Timestamp de criação preenchido com a data atual para padrões arquivísticos.
  - `apps/server/src/routes/compile/tests.rs`: casos de sucesso e 400 para cada regra acima, mantendo o teste atual de `generation`.
- Não inclui:
  - Gerar o PDF com as opções (T-68).
  - Título do documento (T-69).
  - UI.

## Critérios de aceite

- [x] `GET .../pdf?generation=N&pages=1-3,5` produz um PDF válido com apenas as páginas pedidas (teste integrado com `tower::ServiceExt::oneshot`).
- [x] `pages=0`, `pages=3-1`, `pages=abc` e página acima do total retornam 400 com mensagem em inglês.
- [x] `accessible=true&tagged=false` é aceito e normalizado para `tagged=true`; `standard=2.0&accessible=true` retorna 400.
- [x] `standard` desconhecido retorna 400 (rejeição do `Query`), sem 500.
- [x] `cargo test -p scribers-server` passa.

## Notas

- Regra de CLI: módulo novo é lógica de negócio dentro de `apps/server`, não scaffold de crate — criação manual permitida; registrar aqui a justificativa.
- Mensagens de erro em inglês (T-37). Usar `ApiError::bad_request`; não criar novo construtor em `error.rs`.
- O parser é pequeno e não justifica dependência nova: o `typst-cli` não é dependência do workspace.

## Referências

- `apps/server/src/routes/compile.rs`, `apps/server/src/routes/compile/tests.rs`
- `typst-pdf-0.15.1`: `PdfOptions`, `PdfStandards::new`, `PdfStandard`
- `typst-library-0.15.1::layout::PageRanges`
- `docs/tasks/PLANEJAMENTO-EXPORT-PDF.md`
