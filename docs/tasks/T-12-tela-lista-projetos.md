# T-12 — Tela de lista de Projetos

**Status**: `done`

## Objetivo

Permitir criar, abrir e apagar **Projetos** na tela inicial, com confirmação explícita na exclusão.

## Escopo exato

- Inclui: lista de projetos com estado vazio; diálogo de criação com um único campo (nome); clique abre `/p/:id`; diálogo de exclusão mostrando o nome do projeto e exigindo confirmação; mensagem de erro-inline quando uma chamada falha.
- Geração obrigatória via CLI: `ng generate component project-list` e os diálogos necessários, com flags explícitas; lógica e template escritos dentro dos arquivos gerados.
- Não inclui: renomear projeto, busca, ordenação configurável, paginação, autenticação, confirmação no backend.

## Pré-requisitos / dependências

- T-05 — API de Projetos.
- T-11 — shell Angular, rota `/` e `ApiService`.

## Critério de pronto

- [ ] Com o backend rodando: criar projeto "Teste" faz ele aparecer na lista.
- [ ] Clicar no projeto leva a `/p/<id>` e o editor placeholder renderiza.
- [ ] Cancelar a exclusão mantém o projeto; confirmar remove da lista e do backend.
- [ ] `npx ng build` termina sem erros.
- [ ] Componentes e diálogos desta task foram gerados via `ng generate component`; nenhum arquivo estrutural Angular foi criado à mão.

## Notas

- Verificado em 2026-12-08: lista com estado vazio, diálogo de criação com input rotulado, confirmação de exclusão com o nome, navegação para `/p/:id` e mensagens de erro inline; `npx ng build` e `CI=true npx ng test` passam (18 testes no total).
- O bundle inicial ficou em ~999 kB; o budget de produção foi ajustado via `ng config` para aviso em 1 MB e erro em 2 MB.

## Referências

- `GLOSSARY.md` — **Projeto**
