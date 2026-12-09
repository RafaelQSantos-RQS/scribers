use std::env;
use std::ffi::OsString;
use std::path::{Path, PathBuf};

pub(crate) const BIND: &str = "127.0.0.1:3000";
const DATA_DIR_ENV: &str = "SCRIBERS_DATA_DIR";
const WEB_DIST_ENV: &str = "SCRIBERS_WEB_DIST";
const WEB_DIST_RELATIVE: &str = "apps/web/dist/scribers-web/browser";

/// Resolves the SPA dist dir: explicit env -> sibling of executable -> dev layout.
pub(crate) fn resolve_web_dist(
    env_value: Option<OsString>,
    exe_dir: Option<&Path>,
    cwd: &Path,
) -> Option<PathBuf> {
    if let Some(value) = env_value {
        let path = PathBuf::from(value);
        if path.is_dir() {
            return Some(path);
        }
    }

    if let Some(exe_dir) = exe_dir {
        for candidate in [exe_dir.join("web"), exe_dir.join("../web")] {
            if candidate.is_dir() {
                return Some(candidate);
            }
        }
    }

    let dev = cwd.join(WEB_DIST_RELATIVE);
    dev.is_dir().then_some(dev)
}

/// Caminhos reais do processo atual para [`resolve_web_dist`].
pub(crate) fn web_dist() -> Option<PathBuf> {
    let exe_dir = env::current_exe()
        .ok()
        .and_then(|exe| exe.parent().map(Path::to_path_buf));
    let cwd = env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    resolve_web_dist(env::var_os(WEB_DIST_ENV), exe_dir.as_deref(), &cwd)
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct Config {
    pub(crate) bind: String,
    pub(crate) data_dir: PathBuf,
}

impl Config {
    pub(crate) fn from_env() -> Self {
        Self::from_data_dir(env::var_os(DATA_DIR_ENV))
    }

    fn from_data_dir(data_dir: Option<OsString>) -> Self {
        Self {
            bind: BIND.to_owned(),
            data_dir: data_dir
                .map(PathBuf::from)
                .unwrap_or_else(|| PathBuf::from("./data")),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_data_dir_is_local_data() {
        let config = Config::from_data_dir(None);
        assert_eq!(config.bind, "127.0.0.1:3000");
        assert_eq!(config.data_dir, PathBuf::from("./data"));
    }

    #[test]
    fn scribers_data_dir_overrides_default() {
        let config = Config::from_data_dir(Some(OsString::from("/tmp/scribers-custom")));
        assert_eq!(config.data_dir, PathBuf::from("/tmp/scribers-custom"));
        assert_eq!(config.bind, "127.0.0.1:3000");
    }

    fn temp_dir(label: &str) -> PathBuf {
        std::env::temp_dir().join(format!("scribers-config-{label}-{}", uuid::Uuid::new_v4()))
    }

    #[test]
    fn web_dist_env_var_takes_precedence() {
        let env_dir = temp_dir("env");
        let cwd = temp_dir("cwd");
        std::fs::create_dir_all(&env_dir).unwrap();
        std::fs::create_dir_all(cwd.join(WEB_DIST_RELATIVE)).unwrap();

        let resolved = resolve_web_dist(Some(OsString::from(env_dir.as_os_str())), None, &cwd);

        assert_eq!(resolved, Some(env_dir.clone()));
        std::fs::remove_dir_all(env_dir).unwrap();
        std::fs::remove_dir_all(cwd).unwrap();
    }

    #[test]
    fn web_dist_falls_back_to_directory_next_to_executable() {
        let root = temp_dir("exe");
        let exe_dir = root.join("bin");
        std::fs::create_dir_all(exe_dir.join("web")).unwrap();
        let cwd = temp_dir("cwd-missing");

        let resolved = resolve_web_dist(None, Some(&exe_dir), &cwd);

        assert_eq!(resolved, Some(exe_dir.join("web")));
        std::fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn web_dist_falls_back_to_development_layout() {
        let cwd = temp_dir("dev");
        let expected = cwd.join(WEB_DIST_RELATIVE);
        std::fs::create_dir_all(&expected).unwrap();

        let resolved = resolve_web_dist(None, None, &cwd);

        assert_eq!(resolved, Some(expected));
        std::fs::remove_dir_all(cwd).unwrap();
    }

    #[test]
    fn web_dist_is_none_when_no_candidate_exists() {
        let cwd = temp_dir("ausente");
        std::fs::create_dir_all(&cwd).unwrap();

        let resolved = resolve_web_dist(Some(OsString::from(cwd.join("nao-existe"))), None, &cwd);

        assert_eq!(resolved, None);
        std::fs::remove_dir_all(cwd).unwrap();
    }

    #[test]
    fn from_env_reads_scribers_data_dir() {
        // Safe: no other test reads environment variables.
        unsafe { env::set_var(DATA_DIR_ENV, "/tmp/scribers-from-env") };
        let config = Config::from_env();
        unsafe { env::remove_var(DATA_DIR_ENV) };
        assert_eq!(config.data_dir, PathBuf::from("/tmp/scribers-from-env"));
    }
}
