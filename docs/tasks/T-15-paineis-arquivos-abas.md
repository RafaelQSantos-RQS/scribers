# T-15 — Painel de arquivos e abas do editor

**Status**: `done`

## Objetivo

Organizar a navegação entre **Arquivos de origem** dentro do editor com uma lista à esquerda e abas no topo.

## Escopo exato

- Inclui: painel esquerdo com a listagem plana vinda de T-06; abas apenas para arquivos abertos; `main.typ` aberta na entrada e sem botão de fechar; clicar num arquivo da lista abre ou reativa a aba existente; X fecha as demais abas; ao trocar de aba, `flush()` de T-14 roda antes da troca; conteúdo do editor acompanha a aba ativa.
- Geração obrigatória via CLI: `ng generate component file-panel` e `ng generate component editor-tabs`, com flags explícitas.
- Não inclui: subpastas, árvore, reordenação de abas, arrastar e soltar, persistência das abas entre sessões.

## Pré-requisitos / dependências

- T-06 — API de Arquivos de origem.
- T-14 — máquina de salvamento com `flush()`.

## Critério de pronto

- [x] Abrir um projeto mostra `main.typ` como única aba, sem X.
- [x] Abrir `capitulo.typ` cria uma segunda aba; clicar de novo reaproveita a mesma aba.
- [x] Editar `capitulo.typ`, trocar para `main.typ` imediatamente: o conteúdo editado foi gravado antes da troca.
- [x] Fechar a aba de `capitulo.typ` mantém `main.typ` aberta.
- [x] Componentes desta task gerados via `ng generate component`; nenhum boilerplate Angular escrito à mão.

## Notas

- Verificado em 2026-12-08: componentes `file-panel`, `editor-tabs` e `workspace` gerados via `npx ng generate component <nome> --standalone --change-detection OnPush --style css --defaults`. Rota `p/:id` em `app.routes.ts` atualizada para carregar `Workspace` de forma lazy (`loadComponent`), mantendo `Editor` isolado com CodeMirror 6 e `editor.spec.ts` intacto.
- `CI=true npx ng test` passou com 9 arquivos de teste (27 testes) e `npx ng build` concluiu sem erros ou avisos (`Initial total: 566.17 kB`, chunk lazy `workspace: 458.02 kB`).

## Referências

- `GLOSSARY.md` — **Arquivo principal**, **Arquivo de origem**
