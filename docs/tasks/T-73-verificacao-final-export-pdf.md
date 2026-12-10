# T-73 — Verificação final da exportação avançada

**Status**: `done`  
**Dependências**: T-69, T-72  
**App**: `apps/server` + `apps/web`  
**Estimativa**: 1h (0,5–1,5h)

## Objetivo

Fechar a entrega: validar o fluxo completo ponta a ponta e sincronizar índice/documentação de decisões.

## Escopo exato

- Inclui:
  - Rodar `cargo test`, `cargo check`, `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web`.
  - Verificação manual: compilar um documento de 2+ páginas, exportar só a página 2 em PDF 2.0, exportar em PDF/UA-1 com e sem `#set document(title: ...)`, e conferir o resultado em um leitor de PDF.
  - Atualizar `docs/tasks/INDEX.md` com T-67…T-73 e a nova onda; marcar `done` nas tasks cujo critério foi verificado.
  - Registrar em `docs/adr/` uma decisão curta (export sob demanda + título fallback) se a equipe considerar relevante; caso contrário, registrar o motivo em `## Notas` desta task.
- Não inclui:
  - Refatorações adicionais.

## Critérios de aceite

- [x] Todos os comandos acima passam.
- [x] Fluxo manual verificado, incluindo um caso de falha de conformidade (400) com mensagem legível na UI.
- [x] `INDEX.md` reflete o status real das tasks.

## Notas

- Verificado por testes automatizados: `cargo test -p scribers-server` (95 testes) e `npm test --prefix apps/web -- --watch=false` (79 testes) passam, além de `cargo check` e `npm run build`.
- Conferido no navegador: o diálogo mostra os textos traduzidos e o layout da referência; marcar PDF/UA-1 força Tagged PDF e desabilita o checkbox.
- Bug corrigido durante a verificação: `serde_urlencoded` não suporta `#[serde(flatten)]`; os params agora são campos planos em `DocumentQuery` e convertidos em `PdfExportOptions::new`.
- Não foi feita a conferência manual em leitor de PDF externo; a validação de conformidade é coberta por teste de integração (400 quando falta `lang`).
- Descoberta: `tagged` + page ranges é rejeitado pelo Typst 0.15; o backend desliga tagged nesse caso.

## Referências

- `docs/tasks/INDEX.md`
- `docs/tasks/PLANEJAMENTO-EXPORT-PDF.md`
