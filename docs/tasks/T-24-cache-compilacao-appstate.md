# T-24 — Cache de compilação por estado da aplicação

**Status**: `done`

## Objetivo

Tirar o cache de compilações do `static` global e vinculá-lo ao `AppState`, evitando vazamento entre instâncias/testes e estado impossível de limpar.

## Escopo exato

- Inclui:
  - Substituir `static CACHE: OnceLock<Mutex<HashMap<...>>>` (`compile_service.rs:37`) por um campo em `AppState` (ex.: `Arc<Mutex<HashMap<String, ProjectState>>>`), injetado nos handlers.
  - Remover projetar estado ao excluir Projeto (ou justificar por que permanece), garantindo que gerar/consultar artefato de Projeto apagado retorne 404.
  - Manter a garantia atual: compilações do mesmo Projeto serializam, Projetos diferentes compilam em paralelo.
- Não inclui: cache em disco, TTL, LRU, persistir artefatos entre reinícios, mudar endpoints de compilação/artefatos.

## Pré-requisitos / dependências

- T-09 — orquestração de compilação e cache de geração.
- T-10 — endpoints de artefatos.

## Critério de pronto

- [x] Não existe mais `static` mutável global no serviço de compilação.
- [x] Dois `AppState` independentes (testes ou instâncias) não compartilham gerações nem artefatos.
- [x] Compilações simultâneas do mesmo Projeto continuam serializadas; de Projetos distintos continuam em paralelo (teste existente mantido/ajustado).
- [x] Após excluir um Projeto, requisições de artefato/última geração não retornam dados antigos.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa.

## Notas

- Origem: auditoria de padrões de projeto em Rust solicitada pelo usuário.
- P1-4 — `static CACHE` sem invalidação (`compile_service.rs:37`); estado global impede testar isolamento e nunca é liberado.
- P3 relacionado — fontes são recarregadas a cada compilação (`compiler.rs:110-112`); avaliar cache de fontes somente se a mudança acima já tocar o caminho de compilação.

### Execução

- `CompileCache` (`Clone + Default`) encapsula o `Arc<Mutex<HashMap<..>>>` e expõe `compile`, `artifact`, `forget` e (só em teste) `latest_generation`; não há mais `static CACHE`.
- `AppState` ganhou `compile_cache: CompileCache`, criado no `main` e em cada fixture de teste.
- `DELETE /api/projects/{id}` chama `compile_cache.forget(&id)` depois de apagar a linha, então artefatos do Projeto excluído deixam de ser servíveis.
- Testes adicionados: `caches_should_be_isolated_between_instances`, `forget_should_discard_project_state` e `deleting_project_discards_its_compilation_artifact` (rota real de exclusão).
- Cache de fontes (P3) ficou de fora: não era necessário para remover o estado global.
- `cargo test --manifest-path apps/server/Cargo.toml`: 67 testes passando ao final desta task.

## Referências

- `apps/server/src/compile_service.rs`
- `apps/server/src/state.rs`
- `docs/adr/0001-compilacao-embarcada-no-backend.md`
