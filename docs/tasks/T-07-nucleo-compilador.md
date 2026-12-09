# T-07 — Núcleo do compilador Typst

**Status**: `done`

## Objetivo

Compilar os **Arquivos de origem** de um diretório de projeto em um **Documento**, produzindo PDF e uma imagem por página, usando o motor Typst embarcado no backend.

## Escopo exato

- Inclui: dependências do motor adicionadas com `cargo add` (typst, typst-pdf, typst-kit); implementação de `World` sobre um diretório de projeto com `main.typ` como entrada; leitura direta do disco (sem cópia para temporário); fontes locais/embutidas disponíveis, sem rede; resolução de `#include` e `image()` por caminho relativo; `typst::compile` → `PagedDocument`; exportação PDF; rasterização de todas as páginas para PNG; struct de resultado com bytes do PDF, vetor de PNGs e diagnósticos brutos.
- Não inclui: pacotes `@preview`, download de fontes em runtime, compilação no navegador/WASM, cache entre compilações (T-09), formatação de diagnósticos (T-08), endpoints HTTP (T-09/T-10).

## Pré-requisitos / dependências

- T-01 — workspace Rust e versão fixada do crate `typst`.
- Contrato: a função recebe um `PathBuf` para a raiz do projeto; a existência de `main.typ` é responsabilidade do chamador.

## Critério de pronto

- [ ] Teste com fixture `= Olá, Typst` produz **Documento** de 1 página, PDF não vazio e 1 PNG não vazio.
- [ ] Teste com `#include("capitulo.typ")` e `image("figura.png")` resolve ambos os arquivos irmãos.
- [ ] Teste roda sem acesso à rede e sem instalar o CLI do Typst.
- [ ] Diagnósticos brutos do compilador são preservados para a task T-08.
- [ ] `cargo check` e `cargo test` passam com versões/features adicionadas via `cargo add`; qualquer exceção está em `## Notas`.

## Notas

- Exceções manuais só são permitidas quando não houver `cargo add` equivalente; registrar aqui o comando ausente e o motivo.
- Verificado em 2026-12-08: `ProjectWorld` implementa `World` sobre o diretório com fontes embutidas, sem rede; `compile_project` devolve PDF + 1 PNG por página; 4 testes próprios passam (hello-world, include+imagem, include quebrado com posição, aviso preservado). API real 0.15.1: `RootedPath::new(..).intern()` já é `FileId`, `Library` está em `typst::Library` e `World::today` usa `typst::foundations::Duration`.

## Referências

- `GLOSSARY.md` — **Compilação**, **Documento**, **Arquivo principal**
- `docs/adr/0001-compilacao-embarcada-no-backend.md`
