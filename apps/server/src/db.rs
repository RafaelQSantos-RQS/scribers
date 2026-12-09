use std::fmt;
use std::path::Path;

use sea_orm::sqlx::types::chrono::Utc;
use sea_orm::{
    ActiveModelTrait, ActiveValue::Set, ConnectionTrait, Database, DatabaseConnection, DbErr,
    EntityTrait, QueryOrder,
};
use uuid::Uuid;

use crate::entities::projects;
use migration::MigratorTrait;

const DB_FILE: &str = "scribers.sqlite3";
const MAX_NAME_CHARS: usize = 200;

#[derive(Debug, Clone)]
pub(crate) struct Project {
    pub(crate) id: String,
    pub(crate) name: String,
    pub(crate) created_at: String,
    pub(crate) updated_at: String,
}

impl From<projects::Model> for Project {
    fn from(model: projects::Model) -> Self {
        Self {
            id: model.id.to_string(),
            name: model.name,
            created_at: model.created_at.to_rfc3339(),
            updated_at: model.updated_at.to_rfc3339(),
        }
    }
}

#[derive(Debug)]
pub(crate) enum DbError {
    InvalidName,
    NotFound,
    Db(DbErr),
    Io(std::io::Error),
}

impl fmt::Display for DbError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidName => write!(f, "invalid project name"),
            Self::NotFound => write!(f, "project not found"),
            Self::Db(error) => write!(f, "database error: {error}"),
            Self::Io(error) => write!(f, "filesystem error: {error}"),
        }
    }
}

impl std::error::Error for DbError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Self::Db(error) => Some(error),
            Self::Io(error) => Some(error),
            Self::InvalidName | Self::NotFound => None,
        }
    }
}

impl From<DbErr> for DbError {
    fn from(error: DbErr) -> Self {
        Self::Db(error)
    }
}

impl From<std::io::Error> for DbError {
    fn from(error: std::io::Error) -> Self {
        Self::Io(error)
    }
}

#[derive(Clone)]
pub(crate) struct ProjectRepository {
    db: DatabaseConnection,
}

impl ProjectRepository {
    pub(crate) async fn new(data_dir: impl AsRef<Path>) -> Result<Self, DbError> {
        let data_dir = data_dir.as_ref();
        tokio::fs::create_dir_all(data_dir).await?;
        let abs_db = std::path::absolute(data_dir.join(DB_FILE))?;
        let url = format!("sqlite://{}?mode=rwc", abs_db.display());
        let db = Database::connect(&url).await?;
        db.execute_unprepared("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;")
            .await?;
        migration::Migrator::up(&db, None).await?;
        Ok(Self { db })
    }

    pub(crate) async fn create(&self, name: &str) -> Result<Project, DbError> {
        let name = valid_name(name)?;
        let now = Utc::now().fixed_offset();
        let id = Uuid::new_v4();
        let model = projects::ActiveModel {
            id: Set(id),
            name: Set(name.to_owned()),
            created_at: Set(now),
            updated_at: Set(now),
        };
        let inserted = model.insert(&self.db).await?;
        Ok(Project::from(inserted))
    }

    pub(crate) async fn list(&self) -> Result<Vec<Project>, DbError> {
        let rows = projects::Entity::find()
            .order_by_desc(projects::Column::UpdatedAt)
            .order_by_desc(projects::Column::Id)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(Project::from).collect())
    }

    pub(crate) async fn find(&self, id: Uuid) -> Result<Project, DbError> {
        projects::Entity::find_by_id(id)
            .one(&self.db)
            .await?
            .map(Project::from)
            .ok_or(DbError::NotFound)
    }

    pub(crate) async fn delete(&self, id: Uuid) -> Result<bool, DbError> {
        let result = projects::Entity::delete_by_id(id).exec(&self.db).await?;
        Ok(result.rows_affected > 0)
    }
}

fn valid_name(name: &str) -> Result<&str, DbError> {
    let trimmed = name.trim();
    if trimmed.is_empty() || trimmed.chars().count() > MAX_NAME_CHARS {
        return Err(DbError::InvalidName);
    }
    Ok(trimmed)
}

#[cfg(test)]
mod tests {
    use std::path::PathBuf;

    use super::*;

    fn temp_data_dir() -> PathBuf {
        std::env::temp_dir().join(format!("scribers-db-{}", Uuid::new_v4()))
    }

    #[tokio::test]
    async fn create_list_and_delete_projects() {
        let dir = temp_data_dir();
        let repository = ProjectRepository::new(&dir).await.unwrap();
        let first = repository.create("Project A").await.unwrap();
        let second = repository.create("Project B").await.unwrap();

        let listed = repository.list().await.unwrap();
        assert_eq!(listed.len(), 2, "listed: {listed:?}");
        assert!(listed.iter().any(|project| project.id == first.id));
        assert!(listed.iter().any(|project| project.id == second.id));

        let first_id = Uuid::parse_str(&first.id).unwrap();
        assert!(repository.delete(first_id).await.unwrap());
        let listed = repository.list().await.unwrap();
        assert_eq!(listed.len(), 1, "listed: {listed:?}");
        assert_eq!(listed[0].id, second.id);
        assert!(!repository.delete(Uuid::new_v4()).await.unwrap());

        repository.db.close().await.unwrap();
        tokio::fs::remove_dir_all(&dir).await.unwrap();
    }

    #[tokio::test]
    async fn find_returns_not_found_for_unknown_id() {
        let dir = temp_data_dir();
        let repository = ProjectRepository::new(&dir).await.unwrap();

        let error = repository.find(Uuid::new_v4()).await.unwrap_err();
        assert!(matches!(error, DbError::NotFound), "unexpected: {error}");

        repository.db.close().await.unwrap();
        tokio::fs::remove_dir_all(&dir).await.unwrap();
    }

    #[tokio::test]
    async fn create_rejects_blank_names() {
        let dir = temp_data_dir();
        let repository = ProjectRepository::new(&dir).await.unwrap();

        for name in ["", "   "] {
            let error = repository.create(name).await.unwrap_err();
            assert!(matches!(error, DbError::InvalidName), "unexpected: {error}");
        }

        repository.db.close().await.unwrap();
        tokio::fs::remove_dir_all(&dir).await.unwrap();
    }

    #[tokio::test]
    async fn create_uses_iso8601_timestamps() {
        let dir = temp_data_dir();
        let repository = ProjectRepository::new(&dir).await.unwrap();

        let project = repository.create("Project").await.unwrap();
        assert!(
            sea_orm::sqlx::types::chrono::DateTime::parse_from_rfc3339(&project.created_at).is_ok()
        );
        assert_eq!(project.created_at, project.updated_at);

        repository.db.close().await.unwrap();
        tokio::fs::remove_dir_all(&dir).await.unwrap();
    }

    #[tokio::test]
    async fn rows_persist_when_repository_is_reopened() {
        let dir = temp_data_dir();
        let created = {
            let repository = ProjectRepository::new(&dir).await.unwrap();
            let project = repository.create("Persisted project").await.unwrap();
            repository.db.close().await.unwrap();
            project
        };

        let repository = ProjectRepository::new(&dir).await.unwrap();
        let created_id = Uuid::parse_str(&created.id).unwrap();
        let found = repository.find(created_id).await.unwrap();
        assert_eq!(found.name, created.name);
        assert_eq!(repository.list().await.unwrap().len(), 1);

        repository.db.close().await.unwrap();
        tokio::fs::remove_dir_all(&dir).await.unwrap();
    }
}
