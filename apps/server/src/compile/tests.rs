use std::fs;
use std::path::Path;
use std::time::Duration;

use uuid::Uuid;

use super::*;

fn project_id() -> String {
    Uuid::new_v4().to_string()
}

fn temp_root() -> PathBuf {
    std::env::temp_dir().join(format!("scribers-compile-service-{}", Uuid::new_v4()))
}

fn write_main(root: &Path, source: &str) {
    fs::create_dir_all(root).expect("criar diretório");
    fs::write(root.join("main.typ"), source).expect("escrever Arquivo principal");
}

#[tokio::test]
async fn compile_should_serve_only_the_latest_successful_generation() {
    let cache = CompileCache::new();
    let id = project_id();
    let root = temp_root();
    write_main(&root, "= Primeira versão\n");

    let first = cache
        .compile(&id, root.clone(), "Test Project")
        .await
        .expect("primeira Compilação");
    let first_artifact = cache
        .artifact(&id, first.generation)
        .expect("artefato da primeira geração");

    write_main(&root, "= Segunda versão\n");
    let second = cache
        .compile(&id, root.clone(), "Test Project")
        .await
        .expect("segunda Compilação");

    assert_eq!(second.generation, 2, "geração deveria crescer: {second:?}");
    assert!(
        cache.artifact(&id, first.generation).is_none(),
        "geração anterior deveria ser descartada"
    );
    let latest = cache
        .artifact(&id, second.generation)
        .expect("artefato da segunda geração");
    assert!(
        !Arc::ptr_eq(&first_artifact.document, &latest.document),
        "o Documento servido deveria ser o da última geração"
    );
    assert!(
        second.diagnostics.is_empty(),
        "Documento válido não deveria ter diagnósticos: {:?}",
        second.diagnostics
    );
    assert_eq!(cache.latest_generation(&id), Some(second.generation));
    fs::remove_dir_all(&root).expect("limpar temporário");
}

#[tokio::test]
async fn compile_should_keep_last_good_document_when_typst_fails() {
    let cache = CompileCache::new();
    let id = project_id();
    let root = temp_root();
    write_main(&root, "= Documento válido\n");

    let good = cache
        .compile(&id, root.clone(), "Test Project")
        .await
        .expect("Compilação válida");
    let kept = cache
        .artifact(&id, good.generation)
        .expect("artefato válido");

    write_main(&root, "#include(\"ausente.typ\")\n");
    let failed = cache
        .compile(&id, root.clone(), "Test Project")
        .await
        .expect("diagnósticos não são erro de API");

    assert!(!failed.ok, "Compilação deveria falhar: {failed:?}");
    assert_eq!(
        failed.generation, good.generation,
        "a geração servível não deveria mudar: {failed:?}"
    );
    assert_eq!(failed.pages, good.pages, "páginas servíveis: {failed:?}");
    assert!(
        failed
            .diagnostics
            .iter()
            .any(|d| d.severity == "error" && d.file == "main.typ" && d.line == 1),
        "esperado erro em main.typ: {:?}",
        failed.diagnostics
    );
    assert!(
        Arc::ptr_eq(
            &cache
                .artifact(&id, good.generation)
                .expect("artefato preservado")
                .document,
            &kept.document
        ),
        "o último Documento válido deveria ser preservado"
    );
    assert_eq!(cache.latest_generation(&id), Some(good.generation));
    fs::remove_dir_all(&root).expect("limpar temporário");
}

#[tokio::test]
async fn compile_should_not_share_the_gate_between_projects() {
    let cache = CompileCache::new();
    let id_a = project_id();
    let id_b = project_id();
    let root_a = temp_root();
    let root_b = temp_root();
    write_main(&root_a, "= Projeto A\n");
    write_main(&root_b, "= Projeto B\n");

    let gate_a = cache.gate_for(&id_a).expect("gate de A");
    let held = gate_a.lock().await;
    let pending_a = tokio::spawn({
        let cache = cache.clone();
        let id = id_a.clone();
        let root = root_a.clone();
        async move { cache.compile(&id, root, "Test Project").await }
    });

    let outcome_b = tokio::time::timeout(Duration::from_secs(30), async {
        cache.compile(&id_b, root_b.clone(), "Test Project").await
    })
    .await
    .expect("B não deveria aguardar o gate de A")
    .expect("Compilação de B falhou");

    assert!(outcome_b.ok, "Compilação de B falhou: {outcome_b:?}");
    drop(held);
    let _ = pending_a.await.expect("tarefa de A");
    fs::remove_dir_all(&root_a).expect("limpar temporário de A");
    fs::remove_dir_all(&root_b).expect("limpar temporário de B");
}

#[tokio::test]
async fn caches_should_be_isolated_between_instances() {
    let first = CompileCache::new();
    let second = CompileCache::new();
    let id = project_id();
    let root = temp_root();
    write_main(&root, "= Documento\n");

    let outcome = first
        .compile(&id, root.clone(), "Test Project")
        .await
        .expect("Compilação na primeira instância");

    assert!(first.artifact(&id, outcome.generation).is_some());
    assert!(
        second.artifact(&id, outcome.generation).is_none(),
        "outra instância não deveria compartilhar o artefato"
    );
    assert_eq!(second.latest_generation(&id), None);
    fs::remove_dir_all(&root).expect("limpar temporário");
}

#[tokio::test]
async fn timeout_should_fail_the_compile_and_not_block_the_next_one() {
    let cache = CompileCache::new();
    let id = project_id();
    let root = temp_root();
    write_main(&root, "= Documento\n");

    let error = cache
        .compile_with_timeout(&id, root.clone(), "Test Project", Duration::from_nanos(1))
        .await
        .expect_err("Compilação deveria exceder o limite");

    assert_eq!(error.status, axum::http::StatusCode::GATEWAY_TIMEOUT);

    let outcome = cache
        .compile(&id, root.clone(), "Test Project")
        .await
        .expect("Compilação seguinte deveria funcionar");
    assert!(outcome.ok, "Compilação seguinte falhou: {outcome:?}");
    fs::remove_dir_all(&root).expect("limpar temporário");
}

#[tokio::test]
async fn forget_should_discard_project_state() {
    let cache = CompileCache::new();
    let id = project_id();
    let root = temp_root();
    write_main(&root, "= Documento\n");
    let outcome = cache
        .compile(&id, root.clone(), "Test Project")
        .await
        .expect("Compilação");

    cache.forget(&id);

    assert!(cache.artifact(&id, outcome.generation).is_none());
    assert_eq!(cache.latest_generation(&id), None);
    fs::remove_dir_all(&root).expect("limpar temporário");
}

#[tokio::test]
async fn compile_should_resolve_import_from_subfolder() {
    let cache = CompileCache::new();
    let id = project_id();
    let root = temp_root();
    fs::create_dir_all(root.join("chapters")).expect("criar subpasta");
    fs::write(root.join("chapters/intro.typ"), "#let title = \"Hello\"\n")
        .expect("gravar intro.typ");
    write_main(&root, "#import \"chapters/intro.typ\": *\n= #title\n");

    let outcome = cache
        .compile(&id, root.clone(), "Test Project")
        .await
        .expect("compilação");

    assert!(outcome.ok, "esperado sucesso: {:?}", outcome.diagnostics);
    fs::remove_dir_all(&root).expect("limpar temporário");
}

#[tokio::test]
async fn compile_should_report_diagnostic_file_for_subfolder_import() {
    let cache = CompileCache::new();
    let id = project_id();
    let root = temp_root();
    fs::create_dir_all(root.join("chapters")).expect("criar subpasta");
    fs::write(root.join("chapters/intro.typ"), "#let x = unknown_var\n").expect("gravar intro.typ");
    write_main(&root, "#import \"chapters/intro.typ\": *\n");

    let outcome = cache
        .compile(&id, root.clone(), "Test Project")
        .await
        .expect("compilação");

    assert!(!outcome.ok, "esperada falha de compilação");
    assert!(
        outcome
            .diagnostics
            .iter()
            .any(|d| d.file == "chapters/intro.typ"),
        "esperado diagnóstico em chapters/intro.typ: {:?}",
        outcome.diagnostics
    );
    fs::remove_dir_all(&root).expect("limpar temporário");
}
