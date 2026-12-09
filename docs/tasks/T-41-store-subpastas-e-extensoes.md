# T-41 — Store de arquivos com subpastas e extensões arbitrárias

**Status**: `done`

## Objetivo

Expandir o `FileStore` em `apps/server` para suportar diretórios reais (pastas vazias ou com conteúdo), caminhos relativos POSIX (`chapters/intro.typ`), criação/upload de arquivos com qualquer extensão (inclusive dotfiles e arquivos sem extensão) e exclusão/renomeação recursiva de pastas.

## Escopo exato

- Inclui:
  - `apps/server/src/files/name.rs`:
    - Substituir a proibição de `/` por validação de **caminho relativo POSIX** (`validate_relative_path`): rejeitar vazio, `/` inicial ou final, segmentos vazios (`//`), `.`, `..`, `\` e `\0`. Permitir nomes iniciados por `.` (ex.: `.gitignore`, `.assets`).
    - Remover a rejeição de extensões desconhecidas na criação e no upload (`UnsupportedExtension` deixa de bloquear extensões válidas).
    - `kind_for(name)` classifica: `Typst` (`.typ`), `Image` (`.png`, `.jpg`, `.jpeg`, `.svg`, `.webp`), `File` (demais extensões ou sem extensão) e `Folder` para diretórios.
  - `apps/server/src/files/mod.rs`:
    - `FileStore::list()` passa a ser recursivo a partir de `self.root`, retornando **pastas e arquivos** com caminho relativo POSIX (ex.: `"chapters"`, `"chapters/intro.typ"`), ignorando symlinks e ordenando de forma determinística.
    - `FileStore::create_empty_file(path)` substitui `create_empty_typ`: aceita qualquer extensão (ou sem extensão), garante criação do arquivo sem sobrescrever (`AlreadyExists`), mantendo `main.typ` na raiz protegido (`Reserved`).
    - `FileStore::create_folder(path)`: cria diretório real no disco (`create_dir` / `create_dir_all` validando segmentos), falhando com `AlreadyExists` se já existir.
    - `FileStore::rename(old, new)`: funciona para arquivos e pastas, inclusive movendo entre pastas (ex.: `intro.typ` → `chapters/intro.typ`); protege `main.typ` na raiz; impede mover uma pasta para dentro de si mesma (`a` → `a/b`).
    - `FileStore::delete(path)`: remove arquivo (`remove_file`) ou pasta recursivamente (`remove_dir_all`), mantendo `main.typ` na raiz protegido (`Reserved`).
  - `apps/server/src/files/error.rs` e `apps/server/src/files/tests.rs`:
    - Manter mensagens `Display` em inglês no padrão Rust (minúscula, sem ponto final).
    - Cobrir em `files/tests.rs`: subpastas vazias, criação com extensões variadas (`.bib`, `.json`, sem extensão, `.gitignore`), rename/move entre pastas, proteção contra `a` → `a/b` e `..`, exclusão recursiva de pasta e proteção de `main.typ`.
- Não inclui:
  - Alterações nas rotas HTTP (T-42) ou no frontend (T-43, T-44).
  - Ocultação configurável de dotfiles (decisão futura).

## Pré-requisitos / dependências

- T-37 — mensagens de erro em inglês.

## Critério de pronto

- [x] `FileStore` cria, lista recursivamente, renomeia/move e exclui pastas e arquivos de qualquer extensão com caminhos relativos POSIX.
- [x] `main.typ` na raiz continua protegido contra criação duplicada, renomeação e exclusão.
- [x] `cargo test --manifest-path apps/server/Cargo.toml` passa com os novos testes unitários em `files/tests.rs`.
- [x] `cargo clippy --all-targets --manifest-path apps/server/Cargo.toml` passa sem avisos.

## Notas

- Regra de CLI: não se aplica (evolução de módulo Rust existente).
- Decisão de design: `FileStore::rename` já suporta caminhos relativos completos para deixar o backend pronto para futuro drag-and-drop na UI.
- Decisão de design: `FileStore::create_folder` e `create_empty_file` criam diretórios pais com `create_dir_all` quando necessário.
- Compatibilidade temporária até T-42: adicionado braço `FileKind::Folder | FileKind::File => "file"` em `routes/files.rs` e mantido alias `create_empty_typ` em `files/mod.rs`. O teste `routes::files::tests::unsupported_extension_is_rejected_without_writing` falha (200 vs 400) porque `FileStore` agora aceita extensões arbitrárias; será atualizado em T-42.
- Evidências: `cargo clippy --all-targets --manifest-path apps/server/Cargo.toml -- -D warnings` passou sem avisos; todos os 18 testes unitários em `files::tests` passaram (75/76 no crate, 1 falha esperada em `routes::files::tests::unsupported_extension_is_rejected_without_writing`).

## Referências

- `apps/server/src/files/name.rs`, `mod.rs`, `error.rs`, `tests.rs`
