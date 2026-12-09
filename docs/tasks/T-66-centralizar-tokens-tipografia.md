# T-66: Centralizar tokens semânticos de tipografia

**Status**: `done`  
**Dependências**: —  
**App**: `apps/web`

## Objetivo
Centralizar os tamanhos de fonte repetidos nos componentes (`0.8125rem`, `0.75rem`, `0.875rem`) em tokens CSS semânticos no `:root` de `apps/web/src/styles.css` (`--scribers-font-sm`, `--scribers-font-xs`, `--scribers-font-md`), evitando novos valores hardcoded conforme a UI cresce.

## Critérios de aceite
- [x] Tokens definidos em `:root` de `apps/web/src/styles.css` e aplicados em `.p-menu .p-menu-item-link`.
- [x] CSS dos componentes migrados para usar os tokens semânticos.
- [x] `npm test --prefix apps/web -- --watch=false` e `npm run build --prefix apps/web` passam.
