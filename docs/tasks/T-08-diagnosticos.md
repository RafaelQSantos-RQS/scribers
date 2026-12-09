# T-08 — Diagnósticos e mapeamento de posição

**Status**: `done`

## Objetivo

Transformar os diagnósticos brutos do Typst em **Diagnóstico**s com arquivo, linha, coluna, severidade e mensagem, para uso no painel do editor.

## Escopo exato

- Inclui: extrair erros e avisos de `typst::compile`; converter o `Span`/id de span para o **Arquivo de origem**, linha e coluna correspondentes via consulta ao `World`; estrutura serializável `Diagnostic { severity, file, line, column, message }`; ordem determinística na saída.
- Não inclui: sublinhados/squiggles no editor, sugestões de correção, tradução de mensagens, agrupamento por arquivo.

## Pré-requisitos / dependências

- T-07 — resultado bruto da compilação e acesso ao `World`.

## Critério de pronto

- [ ] Teste com erro de sintaxe em `main.typ` retorna severidade `error`, `file = "main.typ"`, linha e coluna ≥ 1 e mensagem não vazia.
- [ ] Teste com `#include("ausente.typ")` aponta para o arquivo e a posição da chamada, não para um arquivo inexistente.
- [ ] Avisos do compilador aparecem com severidade `warning`.
- [ ] Duas compilações do mesmo documento produzem a mesma lista de **Diagnóstico**s.

## Notas

- Entregue dentro de `compiler.rs` (T-07), sem módulo separado: `Diagnostic` serializável com severidade `error`/`warning`, `arquivo:linha:coluna` 1-based via `WorldExt::range` + `Lines::byte_to_line_column`, ordem determinística. Testes: erro em `main.typ` com posição real (linha 1, coluna 9), `#include` ausente apontando para a chamada e aviso do Typst preservado.

## Referências

- `GLOSSARY.md` — **Diagnóstico**
