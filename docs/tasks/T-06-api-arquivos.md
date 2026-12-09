# T-06 — API de Arquivos de origem

**Status**: `done`

## Objetivo

Expor listagem, criação, edição, renomeação, exclusão e upload de imagens dos **Arquivos de origem** de um **Projeto**.

## Escopo exato

- Inclui: `GET /api/projects/:id/files` (nome, tipo, tamanho); `POST /api/projects/:id/files` com `{ "name": string }` (arquivo `.typ` vazio); `PUT /api/projects/:id/files/:name` com texto integral; `PATCH /api/projects/:id/files/:name` com `{ "newName": string }`; `DELETE /api/projects/:id/files/:name`; `POST /api/projects/:id/files/upload` (multipart, PNG/JPG/SVG); toda validação de nome e extensão vem de T-04; nomes na URL são percent-encoded.
- Não inclui: subpastas, diff/CRDT, reescrita de `#include`/`image`, versionamento, lixeira, confirmação no backend.

## Pré-requisitos / dependências

- T-04 — store de arquivos, validação e regras do **Arquivo principal**.

## Critério de pronto

- [ ] Teste de integração: criar `capitulo.typ`, gravar texto, ler de volta, renomear para `cap1.typ`, excluir; a listagem reflete cada passo.
- [ ] Upload de um PNG pequeno persiste os bytes e aparece na listagem.
- [ ] Tentativa de path traversal (`..%2Ffora.typ`), renomear/excluir `main.typ` e extensão não permitida retornam `4xx` sem gravar nada.
- [ ] Nenhum endpoint aceita um caminho com mais de um segmento.

## Notas

- Verificado em 2026-12-08: 13 testes próprios passam, incluindo upload multipart, proteção de `main.typ`, traversal e o `GET /api/projects/{id}/files/{name}` adicionado para o editor ler o conteúdo (`text/plain; charset=utf-8`). `kind` serializa como `typ`/`image` e o corpo do upload é limitado a 10 MB.

## Referências

- `GLOSSARY.md` — **Arquivo de origem**, **Arquivo principal**
