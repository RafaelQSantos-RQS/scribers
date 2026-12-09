use super::*;
use uuid::Uuid;

fn temp_root() -> PathBuf {
    std::env::temp_dir().join(format!("scribers-files-{}", Uuid::new_v4()))
}

#[test]
fn create_creates_main_typ_with_initial_content() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");

    let content = store.read(MAIN).expect("ler arquivo principal");

    assert_eq!(content, INITIAL_MAIN.as_bytes());
    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn create_preserves_existing_main_typ() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");
    store
        .write_text(MAIN, "conteúdo editado")
        .expect("editar arquivo principal");

    let again = FileStore::create(&temp, "p1").expect("reabrir store");
    let content = again.read(MAIN).expect("ler arquivo principal");

    assert_eq!(content, "conteúdo editado".as_bytes());
    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn write_text_round_trips_content() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");

    store
        .write_text("cap.typ", "= Capítulo\n\nTexto.\n")
        .expect("gravar texto");
    let content = store.read("cap.typ").expect("ler texto");

    assert_eq!(content, "= Capítulo\n\nTexto.\n".as_bytes());
    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn write_bytes_round_trips_image() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");
    let bytes = [0x89, 0x50, 0x4e, 0x47, 0x00, 0xff];

    store.write_bytes("fig.PNG", &bytes).expect("gravar imagem");
    let content = store.read("fig.PNG").expect("ler imagem");

    assert_eq!(content, bytes);
    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn list_returns_recursive_sorted_entries() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");
    store.write_text("z.typ", "z").expect("gravar z");
    store.write_bytes("a.png", &[1, 2, 3]).expect("gravar a");
    store.create_folder("pasta").expect("criar subpasta");
    store
        .write_text("pasta/escondido.typ", "x")
        .expect("gravar na subpasta");

    let entries = store.list().expect("listar arquivos");

    assert_eq!(
        entries,
        vec![
            FileEntry {
                name: "a.png".into(),
                kind: FileKind::Image,
                size: 3,
            },
            FileEntry {
                name: MAIN.into(),
                kind: FileKind::Typst,
                size: INITIAL_MAIN.len() as u64,
            },
            FileEntry {
                name: "pasta".into(),
                kind: FileKind::Folder,
                size: 0,
            },
            FileEntry {
                name: "pasta/escondido.typ".into(),
                kind: FileKind::Typst,
                size: 1,
            },
            FileEntry {
                name: "z.typ".into(),
                kind: FileKind::Typst,
                size: 1,
            },
        ]
    );
    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn write_rejects_traversal_and_invalid_names_without_writing() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");

    for name in [
        "../segredo.typ",
        "/abs.typ",
        "a/",
        "a//b.typ",
        "a/../b.typ",
        "a/./b.typ",
        "..",
        ".",
        "",
        "a\\b.typ",
        "a\0b.typ",
    ] {
        assert!(
            store.write_text(name, "vazamento").is_err(),
            "nome deveria ser rejeitado: {name:?}"
        );
    }

    assert!(!temp.join("projects/segredo.typ").exists());
    assert_eq!(store.list().expect("listar").len(), 1);
    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn write_and_create_empty_file_support_arbitrary_extensions_and_dotfiles() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");

    store.create_empty_file("refs.bib").expect("criar bib");
    store.create_empty_file("Makefile").expect("criar sem extensao");
    store.create_empty_file(".gitignore").expect("criar dotfile");
    store.write_text("config.json", "{}").expect("gravar json");
    store.write_bytes("logo.webp", &[1, 2]).expect("gravar webp");

    let entries = store.list().expect("listar");
    assert!(entries.iter().any(|e| e.name == "refs.bib" && e.kind == FileKind::File));
    assert!(entries.iter().any(|e| e.name == "Makefile" && e.kind == FileKind::File));
    assert!(entries.iter().any(|e| e.name == ".gitignore" && e.kind == FileKind::File));
    assert!(entries.iter().any(|e| e.name == "config.json" && e.kind == FileKind::File));
    assert!(entries.iter().any(|e| e.name == "logo.webp" && e.kind == FileKind::Image));

    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn create_folder_and_rename_move_between_folders() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");

    store.create_folder("chapters/empty").expect("criar pasta aninhada");
    assert!(matches!(
        store.create_folder("chapters/empty"),
        Err(FileError::AlreadyExists)
    ));

    store.write_text("intro.typ", "hello").expect("gravar intro");
    store
        .rename("intro.typ", "chapters/intro.typ")
        .expect("mover para subpasta");
    assert_eq!(store.read("chapters/intro.typ").expect("ler"), b"hello");

    assert!(matches!(
        store.rename("chapters", "chapters/sub"),
        Err(FileError::InvalidName)
    ));

    store.rename("chapters", "sections").expect("renomear pasta");
    assert_eq!(store.read("sections/intro.typ").expect("ler"), b"hello");

    store.delete("sections").expect("excluir pasta recursivamente");
    assert!(matches!(store.read("sections/intro.typ"), Err(FileError::NotFound)));

    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn rename_rejects_main_typ() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");

    let result = store.rename(MAIN, "cap.typ");

    assert!(matches!(result, Err(FileError::Reserved)));
    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn delete_rejects_main_typ() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");

    let result = store.delete(MAIN);

    assert!(matches!(result, Err(FileError::Reserved)));
    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn create_empty_typ_rejects_main_typ() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");

    let result = store.create_empty_typ(MAIN);

    assert!(matches!(result, Err(FileError::Reserved)));
    assert_eq!(
        store.read(MAIN).expect("ler principal"),
        INITIAL_MAIN.as_bytes()
    );
    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn rename_to_existing_name_returns_already_exists() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");
    store.write_text("cap.typ", "um").expect("gravar cap");
    store.write_text("outro.typ", "dois").expect("gravar outro");

    let result = store.rename("cap.typ", "outro.typ");

    assert!(matches!(result, Err(FileError::AlreadyExists)));
    assert_eq!(
        store.read("outro.typ").expect("ler outro"),
        "dois".as_bytes()
    );
    assert!(store.read("cap.typ").is_ok(), "origem deveria continuar lá");
    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn rename_cap_typ_to_cap1_typ_succeeds() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");
    store.write_text("cap.typ", "conteúdo").expect("gravar cap");

    store.rename("cap.typ", "cap1.typ").expect("renomear cap");
    let content = store.read("cap1.typ").expect("ler cap1");

    assert_eq!(content, "conteúdo".as_bytes());
    assert!(matches!(store.read("cap.typ"), Err(FileError::NotFound)));
    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn delete_cap1_typ_succeeds() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");
    store.create_empty_typ("cap1.typ").expect("criar cap1");

    store.delete("cap1.typ").expect("excluir cap1");

    assert!(matches!(store.read("cap1.typ"), Err(FileError::NotFound)));
    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[cfg(unix)]
#[test]
fn read_and_write_reject_symlink_outside_root() {
    let temp = temp_root();
    let store = FileStore::create(&temp, "p1").expect("criar store");
    let outside = temp.join("segredo.typ");
    fs::write(&outside, "segredo").expect("criar arquivo externo");
    let link = temp.join("projects/p1/link.typ");
    std::os::unix::fs::symlink(&outside, &link).expect("criar symlink");

    assert!(store.read("link.typ").is_err());
    assert!(store.write_text("link.typ", "vazamento").is_err());
    assert!(
        !store
            .list()
            .expect("listar")
            .iter()
            .any(|e| e.name == "link.typ")
    );
    assert_eq!(fs::read(&outside).expect("ler externo"), b"segredo");
    fs::remove_dir_all(&temp).expect("limpar temp");
}

#[test]
fn open_rejects_traversal_in_project_id() {
    let temp = temp_root();

    let result = FileStore::open(&temp, "../outro");

    assert!(matches!(result, Err(FileError::InvalidName)));
}

#[test]
fn open_does_not_create_directory_or_main_typ() {
    let temp = temp_root();

    let store = FileStore::open(&temp, "p1").expect("abrir store");

    assert!(!store.exists());
    assert!(!temp.join("projects/p1").exists());
}

#[test]
fn create_makes_directory_and_main_typ_available() {
    let temp = temp_root();

    let store = FileStore::create(&temp, "p1").expect("criar store");

    assert!(store.exists());
    assert_eq!(
        store.read(MAIN).expect("ler arquivo principal"),
        INITIAL_MAIN.as_bytes()
    );
    fs::remove_dir_all(&temp).expect("limpar temp");
}
