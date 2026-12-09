# T-13 — Componente editor CodeMirror 6

**Status**: `done`

## Objetivo

Envolver o CodeMirror 6 em um componente Angular com destaque de sintaxe Typst, tema claro e evento de salvamento.

## Escopo exato

- Inclui: instância do CodeMirror 6 com `codemirror-lang-typst` no modo Lezer (`typst_lezer`, sem WASM); leitura/escrita de conteúdo via signals de entrada/saída; interceptação de Ctrl/⌘+S emitindo evento de "salvar agora"; tema claro único.
- Geração obrigatória via CLI: `ng generate component editor --style=css --standalone`; dependências do CodeMirror instaladas com `npm install` (não há `ng add` oficial).
- Não inclui: autocomplete, sublinhados de diagnóstico, temas, múltiplos cursores, atalhos adicionais, integração com arquivos (T-15).

## Pré-requisitos / dependências

- T-11 — shell Angular e modelos.

## Critério de pronto

- [ ] `npx ng build` termina sem erros.
- [ ] Ao digitar `= Título` no navegador, o texto recebe destaque de sintaxe Typst.
- [ ] Ctrl/⌘+S não dispara o "salvar página" do navegador e emite o evento do componente.
- [ ] Trocar o signal de conteúdo troca o texto exibido no editor.
- [ ] Componente gerado via `ng generate component`; nenhum boilerplate Angular escrito à mão.

## Notas

- Verificado em 2026-12-08: `Editor` expõe `content`, `contentChange` e `saveRequested`; usa `typst_lezer` importado de `codemirror-lang-typst/lezer` com o linter filtrado; Ctrl/⌘+S interceptado; `npx ng build` e `CI=true npx ng test` passam (4 arquivos, 6 testes).
- Bundle inicial ficou em ~809 kB (aviso de budget 500 kB, abaixo do limite de erro 1 MB) por causa de CodeMirror + Optimus UI.

## Referências

- Decisão da rodada 1 Q8: CodeMirror 6 + `codemirror-lang-typst` em vez de Monaco.
