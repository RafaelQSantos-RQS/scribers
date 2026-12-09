# T-25 — Caminho do dist independente de `CARGO_MANIFEST_DIR`

**Status**: `done`

## Objetivo

Permitir que o binário encontre a SPA em produção e fora do checkout, sem depender do diretório do crate em tempo de compilação.

## Escopo exato

- Inclui:
  - Remover `env!("CARGO_MANIFEST_DIR")` de `routes.rs:16` como única fonte do caminho do dist.
  - Definir precedência: variável de ambiente de configuração (ex.: `SCRIBERS_WEB_DIST`) → caminho derivado do executável (`current_exe()`) → fallback de desenvolvimento documentado.
  - Se o dist não existir, registrar aviso claro e continuar servindo apenas `/api` (sem panic).
- Não inclui: embutir os assets no binário (`include_dir`), Docker, CI, mudar `just build`/`just dev` além de repassar a variável se necessário.

## Pré-requisitos / dependências

- T-20 — servir a SPA pelo Axum.

## Critério de pronto

- [x] `SCRIBERS_WEB_DIST=/caminho/custom cargo run --manifest-path apps/server/Cargo.toml` serve a SPA desse caminho.
- [x] Sem a variável, o binário release encontra o dist a partir da própria localização (testado copiando o binário para outro diretório).
- [x] Dist ausente não derruba o processo; `GET /api/health` continua 200.
- [x] `just dev` continua servindo `/` e `/p/<id>` com 200 e `<app-root>`.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa.

## Notas

- Origem: auditoria de padrões de projeto em Rust solicitada pelo usuário.
- P1-5 — `env!("CARGO_MANIFEST_DIR")` (`routes.rs:16`) fixa o caminho do dist no diretório do crate; o binário só funciona no checkout local.
- Documentar a precedência no `README.md` ao concluir.

### Execução

- `config::resolve_web_dist(env, exe_dir, cwd)` define a precedência: `SCRIBERS_WEB_DIST` (se for diretório) → `web/` ou `../web/` ao lado do executável → `apps/web/dist/scribers-web/browser` no diretório de trabalho. `config::web_dist()` alimenta os caminhos reais do processo.
- `routes::router` usa `web_dist()`; sem dist, emite `tracing::warn!` e sobe apenas com `/api` (sem panic).
- `env!("CARGO_MANIFEST_DIR")` saiu do caminho do dist.
- Testes em `config.rs`: precedência da env, pasta ao lado do executável, layout de desenvolvimento e ausência de candidato.
- Verificação manual com o binário release e `SCRIBERS_WEB_DIST` apontando para o dist real: `/` 200 com `<app-root>`, `/p/qualquer` 200 e `/api/health` 200.
- Verificação manual do executável copiado: binário em `/tmp/scribers-dist-test/bin/` com o dist em `bin/web/`, executado de outro diretório e sem `SCRIBERS_WEB_DIST`, serviu `/` 200 com `<app-root>` e logou `dist=/tmp/scribers-dist-test/bin/web`.
- `README.md` documenta a ordem de resolução.

## Referências

- `apps/server/src/routes.rs`
- `apps/server/src/config.rs`
- `README.md`
