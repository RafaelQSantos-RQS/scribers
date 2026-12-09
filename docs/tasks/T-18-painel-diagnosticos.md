# T-18 — Painel de Diagnósticos

**Status**: `done`

## Objetivo

Apresentar erros e avisos da **Compilação** e permitir navegar até a posição exata no **Arquivo de origem**.

## Escopo exato

- Inclui: painel inferior no editor; abertura automática quando há **Diagnóstico**s e fechamento quando a compilação passa; cada item mostra `arquivo:linha:coluna`, severidade e mensagem; clique abre o arquivo em aba e leva o cursor até linha/coluna; uso da lista de T-08/T-09.
- Geração obrigatória via CLI: `ng generate component diagnostics-panel`, com flags explícitas.
- Não inclui: sublinhado no editor, ordenação configurável, filtro por severidade, agrupamento, tradução de mensagens.

## Pré-requisitos / dependências

- T-09 — resposta de `POST /compile` com diagnósticos estruturados.
- T-15 — abas e painel de arquivos para abrir o arquivo apontado.

## Critério de pronto

- [x] Inserir `#include("ausente.typ")` faz o painel abrir com item apontando para `main.typ:linha:coluna`.
- [x] Clicar no item abre o arquivo correspondente e posiciona o cursor na linha informada.
- [x] Corrigir o documento faz o painel fechar sozinho na próxima compilação bem-sucedida.
- [x] Avisos aparecem com severidade distinta de erros.
- [x] Componente gerado via `ng generate component`; nenhum arquivo estrutural Angular criado à mão.

## Referências

- `GLOSSARY.md` — **Diagnóstico**, **Arquivo de origem**
