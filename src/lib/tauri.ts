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
  getProjects: () => invoke<ProjectConfig[]>("get_projects"),
  saveProject: (project: ProjectConfig) =>
    invoke<ProjectConfig[]>("save_project", { project }),
  deleteProject: (projectId: string) =>
    invoke<ProjectConfig[]>("delete_project", { projectId }),
  detectProjectProfile: (dirPath: string) =>
    invoke<DetectedProjectInfo>("detect_project_profile", { dirPath }),
  prepareProjectWorkspace: (
    project: ProjectConfig,
    options: PrepareWorkspaceOptions
  ) => invoke<string[]>("prepare_project_workspace", { project, options }),

  // Google Drive OAuth & Cloud Explorer
  checkGdriveConnection: () => invoke<DriveStatus>("check_gdrive_connection"),
  connectGdriveOauth: (remoteName = "gdrive") =>
    invoke<DriveStatus>("connect_gdrive_oauth", { remoteName }),
  listGdriveDirs: (remote: string, path: string) =>
    invoke<DriveFolder[]>("list_gdrive_dirs", { remote, path }),
  createGdriveDir: (remote: string, path: string, folderName: string) =>
    invoke<string>("create_gdrive_dir", { remote, path, folderName }),
  bindGdriveFolder: (projectId: string, remoteBase: string) =>
    invoke<ProjectConfig[]>("bind_gdrive_folder", { projectId, remoteBase }),

  openConfigFile: () => invoke<void>("open_config_file"),
  revealInFolder: (path: string) => invoke<void>("reveal_in_folder", { path }),

  exportProjectZip: (projectId: string, outputZipPath: string) =>
    invoke<ZipExportResult>("export_project_zip", { projectId, outputZipPath }),
  importProjectZip: (zipPath: string, targetParentDir: string) =>
    invoke<ProjectConfig>("import_project_zip", { zipPath, targetParentDir }),

  getGitStatus: (projectId: string) =>
    invoke<GitStatusResult>("get_git_status", { projectId }),
  getGitDiff: (projectId: string) =>
    invoke<GitDiffResult>("get_git_diff", { projectId }),
  gitCommit: (projectId: string, message: string) =>
    invoke<string>("git_commit", { projectId, message }),
  gitUndo: (projectId: string) => invoke<string>("git_undo", { projectId }),
  pushProject: (projectId: string) => invoke<string>("push_project", { projectId }),
  pullProject: (projectId: string) => invoke<string>("pull_project", { projectId }),
  clearIncoming: (projectId: string) =>
    invoke<string>("clear_incoming", { projectId }),
  deployProject: (projectId: string) =>
    invoke<string>("deploy_project", { projectId }),

  pickDirectory: async (title = "Выберите папку проекта"): Promise<string | null> => {
    const selected = await open({
      directory: true,
      multiple: false,
      title,
    });
    if (typeof selected === "string") return selected;
    return null;
  },

  pickZipFile: async (): Promise<string | null> => {
    const selected = await open({
      directory: false,
      multiple: false,
      title: "Выберите ZIP-архив проекта",
      filters: [{ name: "ZIP Archive", extensions: ["zip"] }],
    });
    if (typeof selected === "string") return selected;
    return null;
  },

  saveZipFile: async (defaultFileName: string): Promise<string | null> => {
    const selected = await save({
      title: "Сохранить чистый ZIP-архив проекта",
      defaultPath: defaultFileName,
      filters: [{ name: "ZIP Archive", extensions: ["zip"] }],
    });
    if (typeof selected === "string") return selected;
    return null;
  },

  onSyncProgress: (
    cb: (payload: SyncProgressEvent) => void
  ): Promise<UnlistenFn> =>
    listen<SyncProgressEvent>("sync-progress", (event) => cb(event.payload)),

  onSyncLog: (cb: (payload: SyncLogEvent) => void): Promise<UnlistenFn> =>
    listen<SyncLogEvent>("sync-log", (event) => cb(event.payload)),
};
