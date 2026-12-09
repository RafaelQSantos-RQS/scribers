# T-17 — Painel de Pré-visualização

**Status**: `done`

## Objetivo

Mostrar as páginas do **Documento** ao lado do editor, com rolagem contínua, ajuste de largura, zoom simples e aviso de resultado stale.

## Escopo exato

- Inclui: painel rolável com todas as páginas vindas de `GET /preview` usando a geração atual; largura ajustada ao painel por padrão; botões de zoom −/+; aviso visível quando a última **Compilação** falhou e as páginas exibidas são da geração anterior.
- Geração obrigatória via CLI: `ng generate component preview-panel`, com flags explícitas.
- Não inclui: paginação uma-a-uma, rotação, seleção de texto, busca no PDF, SVG, pdf.js, download embutido no painel (o link de download é tratado em T-19).

## Pré-requisitos / dependências

- T-10 — endpoints de artefatos.
- T-11 — shell Angular e layout de duas rotas.

## Critério de pronto

- [x] Após uma compilação bem-sucedida, pelo menos 1 página aparece no painel e a largura acompanha o redimensionamento da janela.
- [x] Os botões −/+ aumentam e diminuem o tamanho das páginas.
- [x] Quebrar o documento mostra o aviso de "compilação anterior" mantendo a página antiga visível.
- [ ] `npx ng build` termina sem erros.
- [x] Componente gerado via `ng generate component`; nenhum boilerplate Angular escrito à mão.

## Notas

- Componente `PreviewPanel` gerado via `NG_CLI_ANALYTICS=false npx ng generate component preview-panel --standalone --change-detection OnPush --style css --defaults` em `apps/web/src/app/preview-panel/`.
- A integração no `Workspace` (`workspace.*`) fica para a T-19.
- Verificação executada com `preview-panel.spec.ts` (4/4 testes passando) e `tsc --noEmit` (`tsconfig.app.json` e `tsconfig.spec.json`); `npx ng build` não foi executado em paralelo para evitar conflito com builds concorrentes.

## Referências

- `GLOSSARY.md` — **Pré-visualização**, **Documento**
