# T-49 — Desativar dark mode automático do Optimus UI (`darkModeSelector: false`)

**Status**: `done`

## Objetivo

Alinhar `p-menu`, `p-dialog` e demais componentes do Optimus UI ao tema claro atual da aplicação, desativando a detecção automática de `prefers-color-scheme: dark` do sistema.

## Escopo exato

- Inclui:
  - `apps/web/src/app/app.config.ts`: configurar `provideOptimus({ theme: { preset: Aura, options: { darkModeSelector: false } } })`.
- Não inclui:
  - Seletor de tema claro/escuro ou tokens customizados (fase futura de design).

## Pré-requisitos / dependências

- T-11 — configuração inicial do `provideOptimus`.

## Critério de pronto

- [x] `app.config.ts` define `options: { darkModeSelector: false }` no tema `Aura`.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.

## Notas

- Regra de CLI: não se aplica (ajuste de opção em `app.config.ts`).

## Referências

- `.agents/skills/optimus-ui/references/guides/styled.md`
- `apps/web/src/app/app.config.ts`
