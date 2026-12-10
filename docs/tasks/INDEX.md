# Índice de Tasks — ScribeRS MVP

Este índice é a fonte de verdade para a execução do MVP. Cada task vive em `docs/tasks/T-XX-*.md` e contém: objetivo, escopo exato, dependências, critério de pronto objetivo e status.

**Status**: `pending` (não iniciada) → `in_progress` (em execução) → `done` (critério de pronto verificado). Se algo impedir o avanço, mantenha `pending` e registre o motivo em `## Notas` na task. Não existe status `blocked`.

## Regra obrigatória — Uso Prioritário de CLI (Zero Scaffold Manual)

Vale para **todas** as tasks. Nenhuma task pode ser marcada `done` sem cumprir esta regra.

1. **Frontend (`apps/web`)**: todo projeto, componente, serviço, rota ou dependência deve ser gerado via Angular CLI (`ng new`, `ng generate component`, `ng generate service`, `ng add`, `npm install`) com flags explícitas (standalone, zoneless, sem SSR). É proibido criar manualmente arquivos estruturais do Angular (`angular.json`, `tsconfig*.json`, boilerplate de componentes/serviços). Rotas são declaradas no `app.routes.ts` gerado pelo `ng new --routing`, nunca em arquivo criado à mão.
2. **Backend (`apps/server`)**: todo crate, estrutura inicial e adição de dependências deve passar pelo Cargo CLI (`cargo new`, `cargo add`, `cargo check`, `cargo test`), evitando edição manual de versões e features no `Cargo.toml` sempre que houver comando equivalente.
3. **Justificação obrigatória**: só é permitido criar/editar arquivos de configuração manualmente quando não existir comando oficial na CLI correspondente (ex.: `justfile`, `proxy.conf.json`, regras de lint) ou quando se tratar de lógica de negócio dentro de arquivos já gerados. Registre a justificativa em `## Notas` da task.

## Tasks

| ID | Task | Dependências | Status |
|---|---|---|---|
| T-01 | Bootstrap do monorepo e pré-requisitos | — | `done` |
| T-02 | Esqueleto Axum: configuração e health check | T-01 | `done` |
| T-03 | Persistência SQLite de metadados de Projetos | T-02 | `done` |
| T-04 | Store de arquivos no disco | T-02 | `done` |
| T-05 | API de Projetos | T-03, T-04 | `done` |
| T-06 | API de Arquivos de origem | T-04 | `done` |
| T-07 | Núcleo do compilador Typst | T-01 | `done` |
| T-08 | Diagnósticos e mapeamento de posição | T-07 | `done` |
| T-09 | Orquestração de compilação e cache de geração | T-05, T-08 | `done` |
| T-10 | Endpoints de artefatos (preview e PDF) | T-09 | `done` |
| T-11 | Shell Angular: rotas, modelos e cliente HTTP | T-01 | `done` |
| T-12 | Tela de lista de Projetos | T-05, T-11 | `done` |
| T-13 | Componente editor CodeMirror 6 | T-11 | `done` |
| T-14 | Indicador de salvamento e debounce | T-13 | `done` |
| T-15 | Painel de arquivos e abas do editor | T-06, T-14 | `done` |
| T-16 | UI de criar/renomear/excluir/upload de arquivos | T-06, T-15 | `done` |
| T-17 | Painel de Pré-visualização | T-10, T-11 | `done` |
| T-18 | Painel de Diagnósticos | T-09, T-15 | `done` |
| T-19 | Ligação autosave → compilação → artefatos | T-09, T-14, T-17, T-18 | `done` |
| T-20 | Servir a SPA pelo Axum e fluxo `just dev/build` | T-02, T-11 | `done` |
| T-21 | Verificação final de aceite e sincronização de docs | T-16, T-19, T-20 | `done` |
| T-22 | Store de arquivos: efeitos colaterais, exclusão de projeto e I/O bloqueante | T-04, T-05, T-06 | `done` |
| T-23 | Semântica de erros HTTP e validação única | T-05, T-06 | `done` |
| T-24 | Cache de compilação por estado da aplicação | T-09, T-10 | `done` |
| T-25 | Caminho do dist independente de `CARGO_MANIFEST_DIR` | T-20 | `done` |
| T-26 | Robustez operacional: lib.rs, shutdown, timeout e observabilidade | T-02, T-09 | `done` |
| T-27 | Módulos por domínio: `routes/`, `compile/` e `files/` | T-22…T-26 | `done` |
| T-28 | Helpers de rota compartilhados (validação e lookup de Projeto) | T-27 | `done` |
| T-29 | Testes unitários volumosos em arquivo próprio | T-27, T-28 | `done` |
| T-30 | Mapeamento de erros no módulo que possui o erro | T-27, T-28 | `done` |
| T-31 | Superfície pública mínima do crate | T-30 | `done` |
| T-32 | Testes de rota com `tower::ServiceExt::oneshot` | T-29, T-31 | `done` |
| T-33 | Alinhar configuração do Cargo (`resolver = "3"`) | T-31, T-32 | `done` |
| T-34 | Comentários: remover excesso e escrever em inglês | T-33 | `done` |
| T-35 | i18n no Angular: catálogo JSON com inglês | T-34 | `done` |
| T-36 | Textos da UI vêm do catálogo (inglês) | T-35 | `done` |
| T-37 | Mensagens de erro e logs da API em inglês | T-34 | `done` |
| T-38 | SeaORM: crate de migração e migração inicial | T-34 | `done` |
| T-39 | Repositório de Projetos assíncrono com SeaORM | T-38 | `done` |
| T-40 | Compilação automática ao abrir projeto | T-19 | `done` |
| T-41 | Store de arquivos com subpastas e extensões arbitrárias | T-37 | `done` |
| T-42 | API de arquivos e pastas com caminhos aninhados | T-41 | `done` |
| T-43 | Árvore de pastas/arquivos e criação de qualquer extensão na UI | T-36, T-42 | `done` |
| T-44 | Editor multi-extensão, abas com paths e diagnósticos | T-43 | `done` |
| T-45 | Clique em arquivos de texto (`file`) e ícones reais na árvore | T-44 | `done` |
| T-46 | Menu de ações (`p-menu`) com 3 pontinhos na árvore de arquivos | T-45 | `done` |
| T-47 | Barra de ações compacta por ícones no painel de arquivos | T-46 | `done` |
| T-48 | Cabeçalho `File Tree` com ações alinhadas à direita | T-47 | `done` |
| T-49 | Desativar dark mode automático do Optimus UI (`darkModeSelector: false`) | T-11 | `done` |
| T-50 | Botões do cabeçalho `File Tree` na raiz e preservação de case no título | T-48 | `done` |
| T-51 | Focar última linha ao clicar no espaço vazio do editor | T-13 | `done` |
| T-52 | Remover outline pontilhado de foco no CodeMirror | T-51 | `done` |
| T-53 | Permitir fechar a aba `main.typ` | T-15 | `done` |
| T-54 | Estado vazio sem aba selecionada e alinhamento de altura `.tabs` / `.preview__toolbar` | T-53 | `done` |
| T-55 | Altura exata de `.preview__toolbar` e eliminação do warning `workspace.defaultProjectName` | T-54 | `done` |
| T-56 | Botão de menu apenas no hover e abertura por clique direito | T-46 | `done` |
| T-57 | Painéis redimensionáveis no Workspace (`p-splitter`) | T-55 | `done` |
| T-58 | Exibir divisor do `p-splitter` apenas no hover/arraste | T-57 | `done` |
| T-59 | Alinhar `.panel__header` com `.tabs` e `.preview__toolbar` | T-55 | `done` |
| T-60 | Seção `Contents` (outline de títulos `.typ`) na barra lateral | T-57, T-58, T-59 | `done` |
| T-61 | Organização visual dos painéis (Contents, divisórias, títulos e Preview) | T-58, T-60 | `done` |
| T-62 | Encolher painel `Contents` para o rodapé ao colapsar | T-61 | `done` |
| T-63 | Título central com menu no `workspace__header` e recompilar no `preview__toolbar` | T-55 | `done` |
| T-64 | Estilizar botão de recompilar no `preview__toolbar` com `p-button` | T-63 | `done` |
| T-65 | Painel de diagnósticos redimensionável (`p-splitter` vertical) | T-57, T-61 | `done` |
| T-66 | Centralizar tokens semânticos de tipografia | — | `done` |
| T-67 | Contrato e validação das opções de export PDF no backend | T-10, T-23 | `done` |
| T-68 | Exportar PDF sob demanda aplicando as opções | T-67 | `done` |
| T-69 | Título do Documento para PDF/UA-1 | T-68 | `done` |
| T-70 | Modelo de opções e URL de PDF no Angular | T-67 | `done` |
| T-71 | Diálogo "Export as PDF" | T-70 | `done` |
| T-72 | Integrar o diálogo de export ao Workspace | T-71 | `done` |
| T-73 | Verificação final da exportação avançada | T-69, T-72 | `done` |

As tasks T-67…T-73 são o planejamento de `docs/tasks/PLANEJAMENTO-EXPORT-PDF.md` (viabilidade, estimativa ≈19h e decisões de desenho).

## Ondas de execução

Tasks na mesma onda não dependem umas das outras e podem ser delegadas:

1. **Onda 1**: T-01
2. **Onda 2**: T-02, T-07, T-11
3. **Onda 3**: T-03, T-04, T-08, T-13
4. **Onda 4**: T-05, T-06, T-14
5. **Onda 5**: T-09, T-15
6. **Onda 6**: T-10, T-16, T-18, T-20
7. **Onda 7**: T-17
8. **Onda 8**: T-19
9. **Onda 9**: T-21
10. **Onda 10** (pós-MVP, melhorias da auditoria de padrões Rust): T-22, T-23, T-24, T-25, T-26
11. **Onda 11** (organização de módulos de `apps/server`): T-27, T-28, T-29, T-30, T-31, T-32, T-33
12. **Onda 12** (higiene de código): T-34
13. **Onda 13** (i18n e textos em inglês): T-35, T-36 (sequenciais) e T-37 (independente, só backend)
14. **Onda 14** (SeaORM): T-38, T-39
15. **Onda 15** (Pastas e extensões — Backend): T-41, T-42 (sequenciais)
16. **Onda 16** (Pastas e extensões — Frontend): T-43, T-44 (sequenciais)
17. **Onda 17** (Export as PDF avançado — contrato): T-67
18. **Onda 18** (Export as PDF avançado — paralelo backend/frontend): T-68, T-70
19. **Onda 19** (Export as PDF avançado): T-69 (sequencial à T-68), T-71 (sequencial à T-70)
20. **Onda 20** (Export as PDF avançado — integração): T-72
21. **Onda 21** (Export as PDF avançado — aceite): T-73

As tasks da Onda 10 não são pré-requisito do MVP já aceito: são correções de qualidade apontadas na auditoria de `apps/server`. T-22 e T-23 alteram `files.rs`/`routes_files.rs` — se rodarem em paralelo, use worktrees separados ou integre uma antes da outra.

As tasks da Onda 11 são **estritamente sequenciais**: todas movem ou reescrevem os mesmos arquivos de rota. Não delegue duas ao mesmo tempo, mesmo em worktrees, porque o merge seria conflitante em quase todo arquivo.

As ondas 12–14 são melhorias pós-MVP pedidas pelo usuário (comentários em inglês, i18n com catálogo JSON e migração de `rusqlite` para SeaORM). T-34 toca todo o código dos dois apps e deve rodar sozinha antes das demais. T-35 → T-36 são sequenciais (mesmos templates e `en.json`); T-37 mexe só no backend e pode rodar em paralelo com elas. T-38 → T-39 são sequenciais: sem a migração e a entidade não há o que o repositório use.

**Atenção ao delegar**: `Cargo.toml`, `package.json`, `justfile`, `README.md` e os arquivos de rotas do Angular são compartilhados. Se duas tasks de uma mesma onda forem executadas por subagents, use worktrees separados ou integre esses arquivos antes de seguir para a onda seguinte.

## Referências comuns

- `GLOSSARY.md` — Projeto, Arquivo de origem, Arquivo principal, Compilação, Documento, Diagnóstico, Pré-visualização.
- `docs/adr/0001-compilacao-embarcada-no-backend.md`
- `docs/adr/0002-sqlite-para-metadados-arquivos-no-disco.md`
- `docs/adr/0003-sem-autenticacao-apenas-localhost.md`
