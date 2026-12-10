# Export as PDF avançado — viabilidade, desenho e estimativa

**Status**: implementado (T-67…T-73 `done`)  
**Data**: 2026-12-10  
**Apps afetados**: `apps/server`, `apps/web`

## Resposta curta

Sim, é possível com o que já está no projeto. O motor é `typst`/`typst-pdf` 0.15.1 (ADR-0001) e a API de export já cobre tudo o que foi pedido:

| Pedido | Recurso existente | O que falta no ScribeRS |
|---|---|---|
| Escolher páginas | `PdfOptions.page_ranges: Option<PageRanges>` | parser/validação da string enviada pelo usuário |
| Padrão de PDF | `PdfStandards::new(&[PdfStandard])` — `1.4`…`2.0`, `A-1b`…`A-4e`, `Ua_1` | expor uma lista segura no query param e no `p-select` |
| PDF/UA-1 (acessível) | `PdfStandard::Ua_1` + validação do Typst | toggle na UI, garantia de título e surfar erros de conformidade |
| Tagged PDF | `PdfOptions.tagged` (já é `true` por padrão) | toggle para desligar; forçar `true` quando UA-1 estiver ativo |
| Título do documento | `DocumentInfo.title` (vem de `#set document(title: ...)`) ou `PagedDocument::info_mut()` | fallback com o nome do **Projeto** quando o fonte não define título |

Nenhuma dependência nova precisa ser adicionada. A chamada que aplica as opções é `typst_pdf::pdf(&PagedDocument, &PdfOptions)` — já usada hoje em `compile/engine.rs`.

## Decisões de desenho

1. **Exportar sob demanda, não recompilar.** Antes o PDF era gerado no compile e guardado em `Artifact.pdf`. Com opções por export, gerar todas as variantes no compile seria desperdício. O `Artifact` agora guarda o `PagedDocument` (confirmado `Send + Sync`) e o handler `/pdf` chama `typst_pdf::pdf` via `spawn_blocking`. As PNGs de pré-visualização continuam sendo geradas no compile.
   - Alternativa descartada: recompilar o Typst a cada export — mais simples, porém lento e duplica diagnósticos.
   - Verificação obrigatória na T-68: confirmar que `PagedDocument` é `Send + Sync + 'static` para viver em `Arc` no cache; se não for, guardar os bytes + recompilar.
2. **Título com fallback do nome do Projeto.** O backend conhece o nome (SeaORM); o cliente não é fonte confiável. Aplicamos `document.info_mut().title = Some(name)` apenas quando o documento não define título. Isso satisfaz o requisito de título do PDF/UA-1 sem exigir que todo usuário edite o `.typ`.
3. **Formato das páginas:** string curta no estilo da CLI do Typst — `1-3,5,7-` (intervalo, página única, intervalo aberto). Parser no backend (`compile/pdf_options.rs`), validado contra o total de páginas do artefato; sem crate novo. **Restrição descoberta na implementação**: o Typst 0.15 não permite tagged PDF com intervalo de páginas — ao exportar um subconjunto, `tagged` é desligado automaticamente (e UA-1 + páginas retorna 400). A UI avisa isso no campo de páginas.
4. **Padrão × UA-1 (ajustado na implementação):** a lista de padrões sai do servidor (`GET /api/pdf-standards`), com os 16 padrões do `typst-pdf` 0.15 mais o `default`; o front-end não hardcoded mais nenhum rótulo/valor. `Ua_1` é um toggle separado, não entra na lista. UA-1 força `tagged = true`. Combinações sem faixa de versão em comum (`2.0`, `A-4`, `A-4f`, `A-4e` com UA-1) vêm marcadas como `unavailableWithUa1` no payload, são desabilitadas na UI e validadas de novo no backend (400). Para que os padrões arquivísticos funcionem, o export passa um timestamp de criação (nova dependência direta `chrono`, já presente no lockfile).
5. **Conformidade não é garantida pelo toggle.** O validador do Typst pode falhar por falta de `lang`, texto alternativo em imagens/equações ou estrutura de títulos. Esses erros devem voltar como HTTP 400 com a mensagem do Typst, não como PDF silenciosamente não conforme. Não criamos novo construtor em `error.rs`: `ApiError::bad_request` atende.
6. **UI segue o padrão do repo:** `p-dialog` com `p-selectbutton` (formato, com PDF ativo e PNG/SVG/HTML desabilitados), `p-select`, `p-checkbox` e textos descritivos via catálogo Transloco (`en.json`). Componente novo gerado por `ng generate component`. O download usa `fetch` para capturar erros de conformidade e reabrir o diálogo com a mensagem do servidor.
7. **Query string sem `flatten`:** `serde_urlencoded` não suporta `#[serde(flatten)]`; `accessible=true` falhava com 400 antes da exportação. Os campos ficam diretos em `DocumentQuery` e são convertidos por `PdfExportOptions::new`.

## Estimativa de esforço

Pressupostos: um dev já familiarizado com o código, sem pesquisas de design, com testes incluídos, `cargo test` e `npm test` locais. Há duas incógnitas pequenas já isoladas na T-68 (Send/Sync e parsing) e na T-69 (acesso ao nome do Projeto).

| Task | Descrição | Estimativa | Intervalo |
|---|---|---|---|
| T-67 | Contrato e validação das opções no backend (parser de páginas, enum de padrão, query do `/pdf`) | 3h | 2–4h |
| T-68 | Exportação sob demanda no motor (guardar `PagedDocument`, aplicar `PdfOptions`, erros de conformidade) | 4h | 3–6h |
| T-69 | Título do Documento com fallback do nome do Projeto | 2h | 1–3h |
| T-70 | Modelo de opções e `ApiService.pdfUrl` no Angular | 1h | 0,5–1,5h |
| T-71 | Diálogo "Export as PDF" (páginas, padrão, UA-1, tagged) + i18n | 6h | 4–8h |
| T-72 | Integração do diálogo no menu do Workspace + specs | 2h | 1–3h |
| T-73 | Verificação final, INDEX e ADR/notas | 1h | 0,5–1,5h |
| **Total** | | **19h** | **12–27h** |

≈ 2,5 dias de trabalho focado. Se o cliente quiser seleção visual das páginas (grid com checkbox por página) em vez do campo de intervalos, some ~4–6h na T-71.

## Ondas de execução

- **Onda 1**: T-67 (congela o contrato HTTP).
- **Onda 2**: T-68 e T-70 (backend e frontend em paralelo; T-68 mexe em `compile/`, T-70 só em `api.ts`/models).
- **Onda 3**: T-69 e T-71 (T-69 depende da T-68; T-71 depende da T-70; arquivos distintos).
- **Onda 4**: T-72 (depende da T-71).
- **Onda 5**: T-73 (depende de todas).

Atenção: T-68 e T-69 **não** rodam em paralelo — ambas editam `compile/engine.rs` e `compile/mod.rs`. T-67 e T-70 tocam contratos complementares; se delegadas em worktrees, concordar os nomes dos params antes.

## Fora de escopo

- Seleção visual de páginas (grid com checkbox) — campo de intervalos atende o pedido com menos código.
- Campo para título customizado na UI (o título vem do `#set document(title: ...)` ou do nome do Projeto).
- Persistir preferências de export por Projeto.
- Exportar vários Projetos de uma vez ou mesclar páginas em um novo arquivo.
- `Content-Disposition` com nome de arquivo sugerido (melhoria opcional de ~0,5h; hoje o link usa `download=''`).

## Referências

- `apps/server/src/compile/engine.rs` — `compile_project`, `typst_pdf::pdf`, `join_messages`.
- `apps/server/src/compile/mod.rs` — `Artifact`, `CompileCache`, `CompileOutcome`.
- `apps/server/src/routes/compile.rs` — `DocumentQuery` e handler `/pdf`.
- `apps/web/src/app/api.ts` — `pdfUrl(projectId, generation)`.
- `apps/web/src/app/workspace/workspace.ts` — `projectMenuItems`, `downloadPdf`.
- Catálogo: `apps/web/public/i18n/en.json`.
- Registro local do crate: `typst-pdf-0.15.1/src/lib.rs` (`PdfOptions`, `PdfStandards`, `PdfStandard`) e `typst-library-0.15.1/src/layout/page.rs` (`PageRanges`).
