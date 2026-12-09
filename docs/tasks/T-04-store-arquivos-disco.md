# T-04 — Store de arquivos no disco

**Status**: `done`

## Objetivo

Implementar o armazenamento dos **Arquivos de origem** de um **Projeto** como arquivos reais em `data/projects/<id>/`, com validação de nomes e conteúdo inicial do **Arquivo principal**.

## Escopo exato

- Inclui: criar a pasta do projeto com `main.typ` contendo `= Novo documento` e um parágrafo curto; listar arquivos de forma plana; ler e gravar conteúdo de texto; gravar bytes de imagem; criar arquivo `.typ` vazio; renomear; excluir; validação de nome simples (sem `/`, `\`, `..`, vazio, `.` ou `..`); allowlist `.typ`, `.png`, `.jpg`, `.jpeg`, `.svg`; `main.typ` não pode ser renomeado, excluído nem recriado.
- Não inclui: subpastas, lixeira, histórico, sincronização com SQLite, referências `#include`/`image` (não são reescritas), compressão.

## Pré-requisitos / dependências

- T-02 — configuração do diretório de dados.
- Convenção: um projeto é identificado por um id opaco; a pasta é `data/projects/<id>/`.

## Critério de pronto

- [ ] `cargo test -p scribers-server` passa com round-trip de texto e de bytes de imagem.
- [ ] Testes provam que `../segredo.typ`, `nome/invalido.typ` e `..` são rejeitados antes de qualquer escrita.
- [ ] Testes provam que renomear/excluir `main.typ` e criar um segundo `main.typ` são rejeitados.
- [ ] A listagem retorna apenas entradas regulares, planas, do diretório do projeto.

## Notas

- Verificado em 2026-12-08: `FileStore` em `apps/server/src/files.rs` cria `data/projects/<id>/` com `main.typ` inicial, lista plana ordenada, round-trip de texto/imagem, validação de nomes/extensões, proteção de `main.typ` e rejeição de symlinks; 14 testes novos passam, total 23 no crate.

## Referências

- `GLOSSARY.md` — **Arquivo de origem**, **Arquivo principal**
- `docs/adr/0002-sqlite-para-metadados-arquivos-no-disco.md`
