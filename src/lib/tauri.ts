import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { open, save } from "@tauri-apps/plugin-dialog";
import type {
  DetectedProjectInfo,
  DriveFolder,
  DriveStatus,
  GitDiffResult,
  GitStatusResult,
  PrepareWorkspaceOptions,
  ProjectConfig,
  SyncLogEvent,
  SyncProgressEvent,
  ZipExportResult,
} from "../types";

export const api = {
  // Projects & Auto-Onboarding
  getProjects: (): Promise<ProjectConfig[]> =>
    invoke<ProjectConfig[]>("get_projects"),

  saveProject: (project: ProjectConfig): Promise<ProjectConfig[]> =>
    invoke<ProjectConfig[]>("save_project", { project }),

  deleteProject: (projectId: string): Promise<ProjectConfig[]> =>
    invoke<ProjectConfig[]>("delete_project", { projectId }),

  detectProjectProfile: (dirPath: string): Promise<DetectedProjectInfo> =>
    invoke<DetectedProjectInfo>("detect_project_profile", { dirPath }),

  prepareProjectWorkspace: (
    project: ProjectConfig,
    options: PrepareWorkspaceOptions
  ): Promise<string[]> =>
    invoke<string[]>("prepare_project_workspace", { project, options }),

  // rclone Auto-Setup & Google Drive Explorer
  checkRcloneInstalled: (): Promise<boolean> =>
    invoke<boolean>("check_rclone_installed"),

  installRclone: (): Promise<string> =>
    invoke<string>("install_rclone"),

  checkGdriveConnection: (): Promise<DriveStatus> =>
    invoke<DriveStatus>("check_gdrive_connection"),

  connectGdriveOauth: (remoteName: string): Promise<DriveStatus> =>
    invoke<DriveStatus>("connect_gdrive_oauth", { remoteName }),

  listGdriveDirs: (remote: string, path: string): Promise<DriveFolder[]> =>
    invoke<DriveFolder[]>("list_gdrive_dirs", { remote, path }),

  createGdriveDir: (
    remote: string,
    path: string,
    folderName: string
  ): Promise<string> =>
    invoke<string>("create_gdrive_dir", { remote, path, folderName }),

  bindGdriveFolder: (
    projectId: string,
    remoteBase: string
  ): Promise<ProjectConfig[]> =>
    invoke<ProjectConfig[]>("bind_gdrive_folder", { projectId, remoteBase }),

  // System & Files
  openConfigFile: (): Promise<void> =>
    invoke<void>("open_config_file"),

  revealInFolder: (path: string): Promise<void> =>
    invoke<void>("reveal_in_folder", { path }),

  // ZIP Bundle Export / Import
  exportProjectZip: (
    projectId: string,
    outputPath: string
  ): Promise<ZipExportResult> =>
    invoke<ZipExportResult>("export_project_zip", { projectId, outputPath }),

  importProjectZip: (
    zipPath: string,
    targetParent: string
  ): Promise<ProjectConfig> =>
    invoke<ProjectConfig>("import_project_zip", { zipPath, targetParent }),

  // Git & Sync Pipeline
  getGitStatus: (projectId: string): Promise<GitStatusResult> =>
    invoke<GitStatusResult>("get_git_status", { projectId }),

  getGitDiff: (projectId: string): Promise<GitDiffResult> =>
    invoke<GitDiffResult>("get_git_diff", { projectId }),

  gitCommit: (projectId: string, message: string): Promise<void> =>
    invoke<void>("git_commit", { projectId, message }),

  gitUndo: (projectId: string): Promise<void> =>
    invoke<void>("git_undo", { projectId }),

  pushProject: (projectId: string): Promise<void> =>
    invoke<void>("push_project", { projectId }),

  pullProject: (projectId: string): Promise<void> =>
    invoke<void>("pull_project", { projectId }),

  clearIncoming: (projectId: string): Promise<void> =>
    invoke<void>("clear_incoming", { projectId }),

  deployProject: (projectId: string): Promise<void> =>
    invoke<void>("deploy_project", { projectId }),

  // Native Dialogs
  pickDirectory: async (title?: string): Promise<string | null> => {
    const selected = await open({
      directory: true,
      multiple: false,
      title,
    });
    return typeof selected === "string" ? selected : null;
  },

  pickZipFile: async (): Promise<string | null> => {
    const selected = await open({
      multiple: false,
      title: "Выберите ZIP-архив проекта",
      filters: [{ name: "ZIP Archive", extensions: ["zip"] }],
    });
    return typeof selected === "string" ? selected : null;
  },

  saveZipFile: async (defaultName: string): Promise<string | null> => {
    const selected = await save({
      defaultPath: defaultName,
      title: "Сохранить чистый ZIP-архив проекта",
      filters: [{ name: "ZIP Archive", extensions: ["zip"] }],
    });
    return typeof selected === "string" ? selected : null;
  },

  // Tauri Event Listeners
  onSyncProgress: (
    handler: (payload: SyncProgressEvent) => void
  ): Promise<UnlistenFn> =>
    listen<SyncProgressEvent>("sync-progress", (event) => {
      handler(event.payload);
    }),

  onSyncLog: (
    handler: (payload: SyncLogEvent) => void
  ): Promise<UnlistenFn> =>
    listen<SyncLogEvent>("sync-log", (event) => {
      handler(event.payload);
    }),
};