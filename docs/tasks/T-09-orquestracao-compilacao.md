# T-09 — Orquestração de compilação e cache de geração

**Status**: `done`

## Objetivo

Disparar a **Compilação** por projeto, serializar execuções concorrentes, descartar resultados obsoletos e manter o último **Documento** válido quando uma compilação falha.

## Escopo exato

- Inclui: `POST /api/projects/:id/compile` lendo os arquivos do disco e retornando `{ generation, diagnostics, ok }`; fila/mutex por projeto com no máximo uma compilação ativa; geração monotonicamente crescente; resultados de gerações superadas descartados; cache em memória guardando apenas a geração mais recente bem-sucedida (PDF + PNGs); falha preserva os artefatos anteriores e marca a resposta como falha; compilações de projetos diferentes podem rodar em paralelo.
- Dependências adicionais (ex.: sincronização do Tokio) entram via `cargo add`; versões/features no `Cargo.toml` não são escritas à mão.
- Não inclui: compilação em background contínua, WebSocket/SSE, persistência de artefatos em disco, retry automático, limite de tamanho de documento.

## Pré-requisitos / dependências

- T-05 — API de Projetos e validação de id.
- T-08 — **Diagnóstico**s formatados.

## Critério de pronto

- [ ] Teste de integração: compilar projeto válido retorna `ok = true`, `generation = 1` e diagnósticos vazios.
- [ ] Duas compilações rápidas no mesmo projeto: só a segunda geração fica disponível e a primeira é descartada.
- [ ] Após sucesso, introduzir erro: a resposta marca falha e traz diagnósticos, mas a geração anterior continua servível (T-10).
- [ ] Teste com dois projetos mostra que suas compilações não se bloqueiam mutuamente.

## Referências

- `GLOSSARY.md` — **Compilação**, **Documento**, **Diagnóstico**
- `docs/adr/0001-compilacao-embarcada-no-backend.md`
