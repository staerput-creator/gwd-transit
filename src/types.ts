export interface DeployStep {
  label: string;
  cmd: string[];
  cwd: string;
}

export interface ProjectConfig {
  id: string;
  name: string;
  project_dir: string;
  remote_base: string;
  filter_file: string;
  strict_source_only: boolean;
  snapshot_extensions: string[];
  snapshot_exclude_dirs: string[];
  snapshot_exclude_files: string[];
  py_check_dir: string;
  py_venv_bin: string;
  deploy_steps: DeployStep[];
}

export interface DetectedProjectInfo {
  stack_label: string;
  profile: ProjectConfig;
  has_git: boolean;
  has_buffer_filter: boolean;
  has_agents_md: boolean;
}

export interface PrepareWorkspaceOptions {
  create_filter: boolean;
  create_agents_md: boolean;
  init_git: boolean;
  strict_source_only: boolean;
  stack_label?: string;
}

export interface ZipExportResult {
  output_path: string;
  size_bytes: number;
  size_text: string;
  file_count: number;
}

export interface DriveStatus {
  connected: boolean;
  remote_name: string;
  used_space: string;
  total_space: string;
  message: string;
}

export interface DriveFolder {
  name: string;
  path: string;
  id: string;
  mod_time: string;
}

export interface SyncProgressEvent {
  stage: string;
  percent: number | null;
  indeterminate: boolean;
  transfers: number;
  total_transfers: number;
  bytes: number;
  total_bytes: number;
  speed_bps: number;
  speed_text: string;
  eta_seconds: number | null;
  eta_text: string;
  active: boolean;
}

export type LogLevel = "info" | "success" | "warn" | "error" | "cmd" | "dim";

export interface SyncLogEvent {
  level: LogLevel | string;
  message: string;
  timestamp: string;
}

export interface LogEntry extends SyncLogEvent {
  id: number;
}

export interface GitStatusResult {
  exists: boolean;
  is_repo: boolean;
  clean: boolean;
  changed_count: number;
  branch: string;
  summary: string;
  lines: string[];
}

export interface GitDiffResult {
  status_short: string;
  diff_text: string;
  changed_count: number;
}
