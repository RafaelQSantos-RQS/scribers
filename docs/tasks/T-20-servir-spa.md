# T-20 — Servir a SPA pelo Axum e fluxo `just dev/build`

**Status**: `done`

## Objetivo

Fazer o backend servir o build do Angular e documentar os comandos de desenvolvimento e produção num único `justfile`.

## Escopo exato

- Inclui: `ServeDir` apontando para `apps/web/dist` com fallback para `index.html` em rotas como `/p/:id`; `just dev` executando backend e `ng serve` com proxy de `/api` para `127.0.0.1:3000`; `just build` gerando o build Angular e o binário Rust; `just test` rodando os testes de backend e o build do frontend; bind continua fixo em `127.0.0.1:3000`.
- Justificação obrigatória: `justfile` e `proxy.conf.json` são escritos à mão porque não existe comando oficial de CLI que os gere; registrar em `## Notas`. Nenhum arquivo Angular é criado manualmente.
- Não inclui: Docker, CI/CD, HTTPS, domínio customizado, gzip/brotli, cache de assets, autenticação.

## Pré-requisitos / dependências

- T-02 — esqueleto Axum.
- T-11 — shell Angular com as rotas `/` e `/p/:id`.

## Critério de pronto

- [x] `just build` termina sem erros e o binário resultante serve a SPA em `http://127.0.0.1:3000/`.
- [x] Abrir diretamente `http://127.0.0.1:3000/p/<id>` retorna o app (fallback SPA), não 404.
- [x] `just dev` inicia backend e frontend com um comando e o frontend consegue chamar `/api`.
- [x] `just test` executa a suíte de backend e o build do frontend.
- [x] Nenhum arquivo estrutural Angular foi criado à mão; exceções manuais justificadas em `## Notas`.

## Notas

- `justfile` e `proxy.conf.json` são manuais porque não existe comando oficial de CLI que os gere; nenhum arquivo Angular entra nessa exceção. A entrada `proxyConfig` do `angular.json` foi gravada com `ng config`, não à mão.
- O builder `application` do Angular 22 emite o `index.html` em `apps/web/dist/scribers-web/browser/`; o `ServeDir` aponta para esse diretório.
- O fallback da SPA usa `ServeDir::fallback(ServeFile::new(index.html))` em vez de `not_found_service`, que força status 404; assim `/p/:id` responde 200 com o app.
- `just dev` usa um script bash com `trap` para derrubar o backend quando o `ng serve` termina.
- Validado: `just build` (release) OK; binário release serviu `/` e `/p/<id>` com 200 e `<app-root>`; `just dev` subiu 4200 + 3000 e `/api/health` respondeu pelo proxy. No frontend não há inspeção visual em navegador nesta verificação.

## Referências

- `docs/adr/0003-sem-autenticacao-apenas-localhost.md`
