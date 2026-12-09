# T-34 — Comentários: remover excesso e escrever em inglês

**Status**: `done`

## Objetivo

Deixar o código sem comentários que apenas repetem o que o código já diz e garantir que todo comentário remanescente esteja em inglês. Comentário deve registrar **por quê**, não **o quê**.

## Escopo exato

- Inclui:
  - `apps/server/src/**/*.rs` — 108 linhas de comentário hoje, das quais 71 contêm acentos de português. Concentração: `compile/engine.rs` (35), `compile/mod.rs` (21), `files/mod.rs` (13), `lib.rs` (9), `routes/mod.rs` (8), `config.rs` (5), `state.rs`/`routes/projects.rs`/`files/name.rs` (4 cada).
  - `apps/web/src/**/*.ts` e `*.html` — 8 comentários, sendo 2 em português (`workspace/workspace.ts:86` e `:208`).
  - Traduzir os comentários de documentação (`//!` de módulo e `///` de item público) e encurtar os que descrevem a assinatura em vez da intenção.
  - Manter (traduzidos) os comentários que registram decisão não óbvia: fallback da SPA com `.fallback`, ordem pasta → linha em `DELETE /api/projects/{id}`, `forget` do cache de compilação, `spawn_blocking` para I/O bloqueante, epoch millis como timestamp, limite de nome, boundary do multipart.
- Não inclui:
  - Traduzir strings de UI, mensagens de erro ou logs (T-36 e T-37).
  - Traduzir `docs/`, `README.md`, `GLOSSARY.md` — a documentação do projeto continua em português.
  - Renomear tipos/funções, reformatar código, alterar lógica, testes ou nomes de teste.

## Pré-requisitos / dependências

- T-33 — estado atual do código.

## Critério de pronto

- [x] Nenhuma linha de comentário em `apps/server/src/**/*.rs` contém caracteres acentuados do português:
  `grep -rnE '^\s*//' apps/server/src | grep -E '[áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ]'` não retorna nada.
- [x] O mesmo grep em `apps/web/src/**/*.ts` e `*.html` (incluindo `<!-- -->`) não retorna nada.
- [x] Linhas de comentário em `apps/server/src` caem de 108 para **no máximo 60** (`grep -rc` somado).
- [x] Todo item `pub` de `apps/server/src/lib.rs` e `apps/server/src/error.rs` continua com doc comment, agora em inglês.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa com a mesma contagem de antes (75 unitários + 1 de integração) e `cargo clippy --all-targets` sem avisos.
- [x] `npm run build --prefix apps/web` passa (as mudanças de comentário não podem quebrar template/TS).

## Notas

- Origem: pedido do usuário — "quero remover o excesso de comentários nos arquivos, e os comentários tem que ser em inglês".
- Critério de julgamento: se o comentário pode ser obtido lendo a linha seguinte, ele sai; se explica uma decisão, um efeito colateral ou uma armadilha da biblioteca, ele fica — traduzido e, se possível, em uma linha.
- Exemplos de remoção: `/// Trava o repositório de Projetos; envenenamento de mutex vira 500.` (o `map_err` já diz), `/// Erros do repositório viram resposta HTTP aqui…` (o `impl` já diz), doc comments que repetem o nome do campo.
- Exemplos de manutenção: o comentário do `builder application` do Angular em `routes/mod.rs`, o motivo de `remove_dir_all` ignorar `NotFound`, o motivo de `spawn_blocking` em `state.rs`.
- Trabalho manual por natureza (não há comando de CLI que remova/traduza comentários); a regra de CLI não se aplica a esta edição.
- Evidências: grep de acentos em `apps/server/src` e `apps/web/src` retornou vazio; contagem de linhas de comentário em `apps/server/src` caiu de 108 para 44; `cargo test` (75 unitários + 1 integração), `cargo clippy --all-targets` (sem avisos) e `npm run build --prefix apps/web` passaram.

## Referências

- `apps/server/src/compile/engine.rs`, `apps/server/src/compile/mod.rs`, `apps/server/src/files/mod.rs`
- `apps/web/src/app/workspace/workspace.ts`
- Rust Style Guide — comentários e documentação (`//!`, `///`, `//`)
