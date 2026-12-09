# T-44 — Editor multi-extensão, abas com paths e diagnósticos

**Status**: `done`

## Objetivo

Adaptar o editor CodeMirror, o gerenciamento de abas e a navegação de diagnósticos no `Workspace` para trabalhar com arquivos de texto de qualquer extensão em subpastas, bloquear abertura de binários/pastas no editor e manter abas consistentes ao renomear ou excluir pastas.

## Escopo exato

- Inclui:
  - `apps/web/src/app/editor/editor.ts`:
    - Receber o caminho/extensão do arquivo ativo para aplicar destaque de sintaxe Typst apenas em `.typ` e modo texto plano nas demais extensões UTF-8.
  - `apps/web/src/app/workspace/workspace.ts` e `apps/web/src/app/editor-tabs/`:
    - Permitir abrir no editor arquivos UTF-8 (`typ` e `file`), impedindo abertura de `folder` e `image`/binários (exibindo aviso amigável se o backend indicar conteúdo não-UTF-8/binário).
    - Suportar caminhos relativos nas abas (exibindo o nome base na aba e o caminho completo em `title`/tooltip para diferenciar homônimos em pastas distintas).
    - Ao excluir uma pasta, fechar automaticamente todas as abas abertas cujo caminho comece com `<pasta>/`; ao renomear pasta/arquivo, atualizar os caminhos nas abas afetadas.
    - Garantir que clicar em um diagnóstico apontando para um arquivo em subpasta (ex.: `chapters/intro.typ`) abra/foque a aba correspondente e posicione o cursor.
  - `apps/web/public/i18n/en.json` e `.spec.ts` (`workspace.spec.ts`, `editor.spec.ts`, `editor-tabs.spec.ts`):
    - Cobrir abertura de arquivo não-`.typ`, proteção contra binário, fechamento de abas ao excluir pasta e clique em diagnóstico em subpasta.
- Não inclui:
  - Syntax highlighting dedicado para linguagens além de Typst (ex.: BibTeX/JSON/Markdown) — fica em texto plano por enquanto.
  - Drag-and-drop na árvore.

## Pré-requisitos / dependências

- T-43 — árvore de pastas/arquivos e `ApiService` atualizado.

## Critério de pronto

- [x] Arquivos `.typ` abrem com highlight Typst; demais arquivos UTF-8 (`.bib`, `.json`, `.txt`, sem extensão) abrem em texto plano; pastas e binários não quebram o editor.
- [x] Excluir/renomear pasta atualiza ou fecha abas afetadas e dispara recompilação consistente.
- [x] Clique em diagnóstico de arquivo em subpasta abre a aba e navega para linha/coluna.
- [x] `npm test --prefix apps/web -- --watch=false`, `npm run build --prefix apps/web` e `just test` passam.

## Notas

- Regra de CLI: não se aplica (edição de componentes e specs existentes).
- Evidências:
  - `npm test --prefix apps/web -- --watch=false`: 14 arquivos, 65 testes passando.
  - `npm run build --prefix apps/web`: build de produção concluído sem erros.
  - `just test`: 80 testes unitários + 1 teste de integração Rust e build Angular passando.

## Referências

- `apps/web/src/app/workspace/workspace.ts`
- `apps/web/src/app/editor/editor.ts`
- `apps/web/src/app/editor-tabs/editor-tabs.ts`
