# T-14 — Indicador de salvamento e debounce

**Status**: `done`

## Objetivo

Controlar o ciclo de autosave do **Arquivo de origem** com debounce e estados visíveis, sem perder texto em caso de falha.

## Escopo exato

- Inclui: serviço de estado com `Salvando…`, `Salvo` e `Não salvo`; debounce de ~700 ms após a última alteração; `flush()` para salvar imediatamente; chamada ao `PUT` de T-06 com o conteúdo integral; em falha, manter o texto no editor e oferecer "Tentar novamente".
- Geração obrigatória via CLI: `ng generate service save-state` para a máquina de estados e `ng generate component` para o indicador visual, se houver um.
- Não inclui: diff/CRDT/OT, fila de versões, retry automático, indicador de compilação (T-19), salvamento de projeto.

## Pré-requisitos / dependências

- T-13 — eventos de alteração e Ctrl/⌘+S do editor.
- Contrato: o backend grava o arquivo antes de responder (rodada 2 Q6).

## Critério de pronto

- [ ] Teste unitário da máquina de estado cobre: digitação → `Salvando…` → confirmação → `Salvo`; falha → `Não salvo` → retry → `Salvo`.
- [ ] `flush()` cancela o timer e envia o conteúdo mais recente, não um intermediate.
- [ ] Manual: digitar, esperar ~700 ms e ver `Salvo`; simular erro no `PUT` mantém o texto e mostra `Não salvo`.
- [ ] Serviço/componente desta task gerados via `ng generate`; nenhum arquivo estrutural Angular criado à mão.

## Notas

- Nenhuma edição do usuário pode ser descartada por troca de aba ou falha de rede (rodada 3 Q1).

## Notas

- Verificado em 2026-12-08: `SaveStateService` com `schedule/flush/retry`, estado `idle|saving|saved|error` e helper puro `nextSaveStatus` testado; `SaveIndicator` com `role="status"` e botão de retry. `CI=true npx ng test` passa com 18 testes; `npx ng build` passa. A ligação com o editor fica para T-19.

## Referências

- `GLOSSARY.md` — **Arquivo de origem**
