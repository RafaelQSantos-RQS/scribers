# T-21 — Verificação final de aceite e sincronização de docs

**Status**: `done`

## Objetivo

Validar o MVP inteiro contra o entendimento fechado e garantir que glossário e ADRs continuam verdadeiros.

## Escopo exato

- Inclui: executar o checklist de aceite; rodar `just test`; conferir que rótulos da UI usam os termos de `GLOSSARY.md`; reler os três ADRs e confirmar que o código não os contradiz; listar explicitamente o que ficou de fora do MVP; marcar todas as tasks como `done` no índice e nos arquivos.
- Não inclui: iniciar features fora do escopo, escrever novos ADRs sem decisão nova, refatoração estética, publishes.

## Pré-requisitos / dependências

- T-16 — UI de operações de arquivos.
- T-19 — loop autosave/compilação/artefatos.
- T-20 — servir SPA e `just dev/build`.

## Critério de pronto

- [x] Checklist: criar projeto; escrever `= Olá, Typst`; ver página sozinha; editar e ver atualizar; criar/renomear/excluir arquivo; adicionar imagem; ver diagnóstico ao quebrar; baixar PDF; recarregar e reabrir projeto; apagar projeto com confirmação.
- [x] `just test` passa do zero.
- [x] `GLOSSARY.md` e os 3 ADRs refletem o implementado; divergências são corrigidas no código ou registradas como nova decisão (não editando ADR antigo).
- [x] `docs/tasks/INDEX.md` e todos os arquivos de task estão com status final coerente.

## Notas

- `just test`: 58 testes Rust passando e build Angular concluído. Os 54 specs de frontend (`npm test -- --watch=false`) também passaram.
- Checklist executado contra o binário release e a API real: projeto criado, `main.typ` salvo, compilação com 1 página, PNG de pré-visualização, PDF válido, edição gerando nova geração, erro de Typst com diagnóstico em `main.typ:1` mantendo o último Documento, criação/renomeação/exclusão de arquivo, upload de imagem, reabertura com nome e conteúdo persistidos e exclusão do projeto (404). `/` e `/p/<id>` servidos com 200 e `<app-root>`.
- Limitação: não há navegador disponível no ambiente, então o clique-a-clique da UI não foi inspecionado visualmente; o comportamento do workspace é coberto pelos specs de componente e o restante pelas chamadas HTTP reais.
- Rótulos conferidos contra o `GLOSSARY.md`: Projetos, Arquivos, Pré-visualização, Diagnósticos, Documento (download em PDF).
- ADRs conferidos: compilação embarcada em Rust (0001), SQLite de metadados e arquivos no disco (0002) e bind apenas em `127.0.0.1` sem autenticação (0003) — todos refletem o código.
- Fora do MVP (não implementado por decisão das tasks): autenticação, acesso pela rede, Docker/CI/CD, HTTPS, gzip/brotli e cache de assets, WebSocket/SSE, compilação ao abrir projeto sem edição, polling contínuo, indicador de “Compilando…”, retry automático de rede, temas e colaboração.

## Referências

- `GLOSSARY.md`
- `docs/adr/0001-compilacao-embarcada-no-backend.md`
- `docs/adr/0002-sqlite-para-metadados-arquivos-no-disco.md`
- `docs/adr/0003-sem-autenticacao-apenas-localhost.md`
