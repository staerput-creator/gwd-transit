use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeployStep {
    pub label: String,
    pub cmd: Vec<String>,
    pub cwd: String,
}

fn default_filter_file() -> String {
    ".buffer_filter".to_string()
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProjectConfig {
    pub id: String,
    pub name: String,
    pub project_dir: String,
    pub remote_base: String,
    #[serde(default = "default_filter_file")]
    pub filter_file: String,
    #[serde(default = "default_true")]
    pub strict_source_only: bool,
    #[serde(default)]
    pub snapshot_extensions: Vec<String>,
    #[serde(default)]
    pub snapshot_exclude_dirs: Vec<String>,
    #[serde(default)]
    pub snapshot_exclude_files: Vec<String>,
    #[serde(default)]
    pub py_check_dir: String,
    #[serde(default)]
    pub py_venv_bin: String,
    #[serde(default)]
    pub deploy_steps: Vec<DeployStep>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DetectedProjectInfo {
    pub stack_label: String,
    pub profile: ProjectConfig,
    pub has_git: bool,
    pub has_buffer_filter: bool,
    pub has_agents_md: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PrepareWorkspaceOptions {
    pub create_filter: bool,
    pub create_agents_md: bool,
    pub init_git: bool,
    #[serde(default = "default_true")]
    pub strict_source_only: bool,
    #[serde(default)]
    pub stack_label: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ZipExportResult {
    pub output_path: String,
    pub size_bytes: u64,
    pub size_text: String,
    pub file_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DriveStatus {
    pub connected: bool,
    pub remote_name: String,
    pub used_space: String,
    pub total_space: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DriveFolder {
    pub name: String,
    pub path: String,
    pub id: String,
    pub mod_time: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SyncProgressEvent {
    pub stage: String,
    pub percent: Option<f64>,
    pub indeterminate: bool,
    pub transfers: u64,
    pub total_transfers: u64,
    pub bytes: u64,
    pub total_bytes: u64,
    pub speed_bps: f64,
    pub speed_text: String,
    pub eta_seconds: Option<f64>,
    pub eta_text: String,
    pub active: bool,
}

impl SyncProgressEvent {
    pub fn idle(stage: impl Into<String>) -> Self {
        Self {
            stage: stage.into(),
            percent: None,
            indeterminate: false,
            transfers: 0,
            total_transfers: 0,
            bytes: 0,
            total_bytes: 0,
            speed_bps: 0.0,
            speed_text: "—".to_string(),
            eta_seconds: None,
            eta_text: "—".to_string(),
            active: false,
        }
    }

    pub fn indeterminate(stage: impl Into<String>) -> Self {
        Self {
            stage: stage.into(),
            percent: None,
            indeterminate: true,
            transfers: 0,
            total_transfers: 0,
            bytes: 0,
            total_bytes: 0,
            speed_bps: 0.0,
            speed_text: "—".to_string(),
            eta_seconds: None,
            eta_text: "расчёт...".to_string(),
            active: true,
        }
    }

    pub fn done(stage: impl Into<String>) -> Self {
        Self {
            stage: stage.into(),
            percent: Some(100.0),
            indeterminate: false,
            transfers: 0,
            total_transfers: 0,
            bytes: 0,
            total_bytes: 0,
            speed_bps: 0.0,
            speed_text: "—".to_string(),
            eta_seconds: Some(0.0),
            eta_text: "готово".to_string(),
            active: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SyncLogEvent {
    pub level: String,
    pub message: String,
    pub timestamp: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GitStatusResult {
    pub exists: bool,
    pub is_repo: bool,
    pub clean: bool,
    pub changed_count: usize,
    pub branch: String,
    pub summary: String,
    pub lines: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GitDiffResult {
    pub status_short: String,
    pub diff_text: String,
    pub changed_count: usize,
}
