# T-10 — Endpoints de artefatos (preview e PDF)

**Status**: `done`

## Objetivo

Servir as páginas da **Pré-visualização** e o PDF do **Documento** da geração atual, de forma explícita para evitar cache stale.

## Escopo exato

- Inclui: `GET /api/projects/:id/preview?page=n&generation=k` com `Content-Type: image/png`; `GET /api/projects/:id/pdf?generation=k` com `Content-Type: application/pdf`; `Cache-Control: no-store`; `404` para geração desconhecida, página fora do intervalo ou projeto inexistente.
- Não inclui: SVG, zoom no servidor, download com nome customizado, streaming, assinatura de URL, persistência dos artefatos.

## Pré-requisitos / dependências

- T-09 — cache de geração com PDF e PNGs em memória.

## Critério de pronto

- [x] Teste de integração: após compilar, `GET /preview?page=1&generation=k` retorna `200` e bytes PNG válidos; `GET /pdf?generation=k` retorna `200` e começa com `%PDF`.
- [x] `generation` diferente da atual e `page=999` retornam `404`.
- [x] Ambas as respostas trazem `Cache-Control: no-store`.

## Referências

- `GLOSSARY.md` — **Pré-visualização**, **Documento**
