mod common;

use common::{app, get, temp_data_dir};

#[tokio::test]
async fn health_endpoint_works_through_the_library_router() {
    let data_dir = temp_data_dir();

    let (status, body) = get(app(&data_dir).await, "/api/health").await;

    assert_eq!(status, 200, "{body}");
    assert!(body.contains("\"status\":\"ok\""), "{body}");
    std::fs::remove_dir_all(data_dir).unwrap();
}
