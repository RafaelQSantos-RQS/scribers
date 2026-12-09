# T-43 — Árvore de pastas/arquivos e criação de qualquer extensão na UI

**Status**: `done`

## Objetivo

Atualizar o cliente HTTP e os componentes de gerenciamento de arquivos do frontend para exibir uma árvore expansível de pastas e arquivos, permitir criar pastas, criar arquivos de qualquer extensão (sem forçar `.typ`) e enviar arquivos de qualquer extensão.

## Escopo exato

- Inclui:
  - `apps/web/src/app/models/project-file.ts` e `apps/web/src/app/api.ts`:
    - Tipar `kind` como `'folder' | 'typ' | 'image' | 'file'` (ou equivalente) e adicionar `createFolder(projectId, path)`.
    - Atualizar `readFile`, `writeFile`, `renameFile`, `deleteFile` para usar o endpoint de caminho aninhado preservando `/` entre segmentos (`split('/').map(encodeURIComponent).join('/')`).
    - Generalizar `uploadImage` → `uploadFile(projectId, file, folder?)` aceitando qualquer arquivo.
  - `apps/web/src/app/file-panel/`:
    - Renderizar árvore hierárquica expansível/colapsável a partir da lista plana de caminhos relativos (exibindo pastas vazias), com seleção de pasta destino e ações de criar arquivo, criar subpasta, enviar arquivo, renomear (no mesmo nível) e excluir.
  - `apps/web/src/app/file-operations/`, `file-name-dialog/` e `file-delete-dialog/`:
    - Remover a injeção automática de `.typ` no `file-name-dialog`: criar exatamente o nome digitado (com ou sem extensão, inclusive dotfiles).
    - Adicionar fluxo de criar pasta (`New folder`) e liberar `<input type="file">` para qualquer extensão (`Upload file`).
    - No `file-delete-dialog`, exibir aviso claro de exclusão recursiva quando o alvo for uma pasta.
  - `apps/web/public/i18n/en.json`:
    - Adicionar/atualizar chaves Transloco em inglês para os novos rótulos, diálogos e erros, sem deixar chaves órfãs.
  - Atualizar/adicionar `.spec.ts` afetados (usando `TranslocoTestingModule`).
- Não inclui:
  - Drag-and-drop para mover arquivos/pastas entre diretórios (etapa futura).
  - Lógica de abertura no CodeMirror/abas/diagnósticos para múltiplas extensões (T-44).

## Pré-requisitos / dependências

- T-36 — catálogo Transloco configurado.
- T-42 — API de arquivos e pastas com caminhos aninhados.

## Critério de pronto

- [x] Árvore exibe pastas vazias e aninhadas com expandir/colapsar e ações por item.
- [x] Usuário cria pastas, cria arquivos de qualquer extensão (sem auto-`.typ`) e envia arquivos de qualquer extensão.
- [x] Exclusão de pasta exibe confirmação de remoção recursiva.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (evolução de componentes Angular já gerados).
- Renomear na UI permanece no mesmo nível (mesmo diretório pai); o backend já aceita path completo para habilitar drag-and-drop depois.
- Evidências: `npm test --prefix apps/web -- --watch=false` (14 test files, 60 tests passed) e `npm run build --prefix apps/web` (exit 0).

## Referências

- `apps/web/src/app/api.ts`, `apps/web/src/app/file-panel/`, `apps/web/src/app/file-operations/`
- `apps/web/public/i18n/en.json`
