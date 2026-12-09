# T-36 — Textos da UI vêm do catálogo (inglês)

**Status**: `done`

## Objetivo

Remover todo texto de interface hardcoded do frontend e lê-lo do catálogo JSON, com inglês como conteúdo. Nenhum template deve conter frase em português.

## Escopo exato

- Inclui:
  - `project-list` (html + ts): título, "Novo projeto", "Abrir", aria-label de apagar, estado vazio, diálogos de criar/apagar, "Nome", "Cancelar", "Criar", "Apagar" e as mensagens de erro de carregar/criar/apagar.
  - `workspace` (html + ts): link "← Projetos", "Compilar"/"Compilando…", "Baixar PDF", mensagens de erro do editor e labels do cabeçalho.
  - `file-panel` (html): aria-label do painel, "Arquivos", "Carregando arquivos…", "principal", "Imagem", "Renomear", "Excluir", "Nenhum arquivo".
  - `file-operations` (html + ts): "Novo arquivo", "Adicionar imagem", aria-label do input, `RENAME_NOTICE`, cabeçalhos/labels/placeholders dos diálogos e mensagens de erro/validação (`Já existe um arquivo chamado …`, `Não foi possível criar/renomear/excluir/enviar…`, `Selecione uma imagem PNG, JPG ou SVG.`).
  - `file-name-dialog` e `file-delete-dialog` (html): "Cancelar", "Criar"/"Renomear", header do diálogo de excluir, mensagem de confirmação com o nome do arquivo.
  - `editor-tabs` (html): aria-labels "Arquivos abertos" e "Fechar <arquivo>".
  - `diagnostics-panel` (html + ts): título, contagem de erros/avisos com singular/plural via ICU MessageFormat (`@jsverse/transloco-messageformat`), `severityLabel()` ("Error"/"Warning") e aria-label da seção.
  - `preview-panel` (html): título, aria-labels de zoom ("Diminuir zoom", "Aumentar zoom", "Ajustar à largura"), texto de compilação obsoleta, alt "Página X de Y", estado vazio.
  - `save-indicator` (html): "Salvando…", "Salvo", "Não salvo", "Tentar novamente".
  - Instalar/configurar `@jsverse/transloco-messageformat` (`provideTranslocoMessageformat()`) para pluralização recomendada pelo Transloco.
  - Usar `TranslocoDirective`/`TranslocoPipe` nos componentes standalone (import explícito) e `TranslocoService` nos pontos com string vinda de TS (erros, `severityLabel`, `RENAME_NOTICE`); parâmetros via `{{ t('files.exists', { name }) }}` / `translate('...', { name })`.
  - Preencher `public/i18n/en.json` com as chaves usadas e atualizar os `.spec.ts` (configurando `TranslocoTestingModule` no `TestBed` e atualizando asserções de texto/aria-label).
- Não inclui:
  - Mensagens devolvidas pela API — continuam sendo exibidas como vêm (T-37 as coloca em inglês); esta task só traduz as mensagens geradas no cliente.
  - Troca de idioma em runtime, outros catálogos, formatação de números/datas ou tradução do `<title>` fixo (`ScribeRS`).
  - Refatorar lógica dos componentes ou mudar estrutura de HTML/CSS.

## Pré-requisitos / dependências

- T-35 — Transloco configurado e catálogo `en.json` existente.

## Critério de pronto

- [x] Nenhum literal em português nos templates/TS de UI: um `grep -rniE '"(projetos|arquivos|salvando|salvo|não salvo|compilar|compilando|baixar|cancelar|criar|apagar|excluir|renomear|carregando|nenhum|adicionar|erro|aviso|pré-visualização|imagem|página|fechar|abrir|nome)' apps/web/src/app --include=*.html --include=*.ts` só encontra nomes de chave, comentários (já em inglês) e código — nenhuma frase exibida ao usuário.
- [x] Todo texto visível em templates vem de `transloco`/`translate`; nenhum `label="..."`, `header="..."`, `aria-label="..."` ou interpolação de frase fixa sobrou.
- [x] `public/i18n/en.json` tem todas as chaves usadas, sem chave órfã (cada chave aparece em algum `.html`/`.ts`).
- [x] Mensagens com nome dinâmico usam parâmetros (ex.: `files.exists` com `{ name }`), sem concatenação de frase no template.
- [x] `npm test --prefix apps/web` passa (specs atualizados para os textos em inglês).
- [x] `npm run build --prefix apps/web` passa.

## Notas

- Regra de CLI: não há comando que extraia/substitua strings; a edição é manual e a justificativa é o próprio conteúdo de tradução. O catálogo e a configuração continuam os gerados em T-35.
- Convenção de chaves: `camelCase` por tela (`projectList.createTitle`), `common.cancel/save/delete`, e nomes de ação no serviço (`files.errors.create`). Evitar chave genérica demais (`label1`).
- O `p-button label` do Optimus UI aceita binding (`[label]="'common.cancel' | transloco"`); o mesmo vale para `header`, `placeholder` e `ariaLabel`.
- Como não há troca de idioma ainda, `TranslocoService.translate()` em getters/computeds é aceitável; quando houver seletor de idioma, esses pontos precisam virar sinal reativo (registrar em T-35 como evolução, não implementar aqui).
- `@jsverse/transloco-messageformat` instalado via `npm install --prefix apps/web @jsverse/transloco-messageformat` (sem flags extras necessárias) e configurado com `provideTranslocoMessageformat()` em `apps/web/src/app/app.config.ts`.
- Evidências de verificação:
  - `grep` em `apps/web/src/app` retornou apenas `class="error"` em dois templates (zero frases em PT-BR).
  - `apps/web/public/i18n/en.json` possui 80 chaves e 0 chaves órfãs.
  - `npm test --prefix apps/web -- --watch=false`: 14 arquivos, 55 testes passando.
  - `npm run build --prefix apps/web`: build concluído sem erros.

## Referências

- `apps/web/src/app/**/*.html` e `*.ts`
- `apps/web/public/i18n/en.json`
- Transloco — *Translation in Components*, *Directive*, *Pipe*, *Params*
