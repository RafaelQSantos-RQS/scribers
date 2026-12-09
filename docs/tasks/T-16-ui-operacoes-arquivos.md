# T-16 — UI de criar/renomear/excluir/upload de arquivos

**Status**: `done`

## Objetivo

Expor no editor as operações de arquivos do MVP: criar arquivo vazio, renomear, excluir com confirmação e adicionar imagem.

## Escopo exato

- Inclui: botão "Novo arquivo" (nome `.typ`) usando T-06; renomear via diálogo; excluir via diálogo com o nome do arquivo; "Adicionar imagem" com seletor PNG/JPG/SVG; atualização da lista e das abas após cada operação; aviso de que referências não são reescritas quando um arquivo é renomeado.
- Geração obrigatória via CLI: `ng generate component file-operations` e diálogos, com flags explícitas.
- Não inclui: subpastas, upload em massa, arrastar arquivos para o editor, lixeira, desfazer, reescrita de referências.

## Pré-requisitos / dependências

- T-06 — API de Arquivos de origem.
- T-15 — painel de arquivos e abas.

## Critério de pronto

- [x] Criar `cap2.typ` faz ele aparecer na lista e abrir em aba.
- [x] Renomear `cap2.typ` para `capitulo2.typ` atualiza lista e aba.
- [x] Upload de PNG pequeno aparece na lista e o backend o serve de volta (via T-06).
- [x] Excluir um arquivo aberto pede confirmação com o nome e fecha a aba correspondente; cancelar não exclui.
- [x] Componentes e diálogos desta task gerados via `ng generate component`; nenhum arquivo estrutural Angular criado à mão.

## Referências

- `GLOSSARY.md` — **Arquivo de origem**, **Arquivo principal**
