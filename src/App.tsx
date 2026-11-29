import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Archive, FolderOpen, X } from "lucide-react";
import { Titlebar } from "./components/Titlebar";
import { EmptyState } from "./components/EmptyState";
import { Sidebar } from "./components/Sidebar";
import { WorkspaceToolbar } from "./components/WorkspaceToolbar";
import { TelemetryCard } from "./components/TelemetryCard";
import { ConsoleLog } from "./components/ConsoleLog";
import { GitDiffModal } from "./components/GitDiffModal";
import { AddProjectModal } from "./components/AddProjectModal";
import { DriveExplorerModal } from "./components/DriveExplorerModal";
import { CommitModal } from "./components/CommitModal";
import { ConfirmModal } from "./components/ConfirmModal";
import { api } from "./lib/tauri";
import type {
  DriveStatus,
  GitDiffResult,
  GitStatusResult,
  LogEntry,
  PrepareWorkspaceOptions,
  ProjectConfig,
  SyncProgressEvent,
  ZipExportResult,
} from "./types";

const INITIAL_PROGRESS: SyncProgressEvent = {
  stage: "Ожидание команды",
  percent: 0,
  indeterminate: false,
  transfers: 0,
  total_transfers: 0,
  bytes: 0,
  total_bytes: 0,
  speed_bps: 0,
  speed_text: "—",
  eta_seconds: null,
  eta_text: "—",
  active: false,
};

export const App: React.FC = () => {
  const [projects, setProjects] = useState<ProjectConfig[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [selectedId, setSelectedId] = useState<string>("");
  const [gitStatuses, setGitStatuses] = useState<
    Record<string, GitStatusResult | undefined>
  >({});
  const [gitLoading, setGitLoading] = useState(false);
  const [driveStatus, setDriveStatus] = useState<DriveStatus | null>(null);

  const [progress, setProgress] = useState<SyncProgressEvent>(INITIAL_PROGRESS);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [activeOp, setActiveOp] = useState<string | null>(null);
  const [lastZipExport, setLastZipExport] = useState<ZipExportResult | null>(null);

  // Modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalInitialDir, setAddModalInitialDir] = useState<string | null>(null);
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [diffModalOpen, setDiffModalOpen] = useState(false);
  const [diffData, setDiffData] = useState<GitDiffResult | null>(null);
  const [diffLoading, setDiffLoading] = useState(false);
  const [commitModalOpen, setCommitModalOpen] = useState(false);
  const [confirmKind, setConfirmKind] = useState<"undo" | "clear" | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<ProjectConfig | null>(null);

  const logIdRef = useRef(1);

  const appendLocalLog = useCallback((level: string, message: string) => {
    const now = new Date();
    const timestamp = now.toTimeString().slice(0, 8);
    setLogs((prev) => [
      ...prev.slice(-1500),
      { id: logIdRef.current++, level, message, timestamp },
    ]);
  }, []);

  const currentProject = useMemo(
    () => projects.find((p) => p.id === selectedId) ?? projects[0] ?? null,
    [projects, selectedId]
  );

  const currentGitStatus = currentProject
    ? gitStatuses[currentProject.id] ?? null
    : null;

  const refreshDriveStatus = useCallback(async (): Promise<DriveStatus | null> => {
    try {
      const status = await api.checkGdriveConnection();
      setDriveStatus(status);
      return status;
    } catch (e) {
      const fallback: DriveStatus = {
        connected: false,
        remote_name: "gdrive",
        used_space: "—",
        total_space: "—",
        message: String(e),
      };
      setDriveStatus(fallback);
      return fallback;
    }
  }, []);

  const refreshGitStatus = useCallback(
    async (projectId: string) => {
      if (!projectId) return;
      setGitLoading(true);
      try {
        const status = await api.getGitStatus(projectId);
        setGitStatuses((prev) => ({ ...prev, [projectId]: status }));
      } catch (e) {
        setGitStatuses((prev) => ({
          ...prev,
          [projectId]: {
            exists: false,
            is_repo: false,
            clean: true,
            changed_count: 0,
            branch: "",
            summary: "Ошибка Git",
            lines: [],
          },
        }));
        appendLocalLog("warn", `Не удалось получить статус Git: ${String(e)}`);
      } finally {
        setGitLoading(false);
      }
    },
    [appendLocalLog]
  );

  const refreshAllGitStatuses = useCallback(async (list: ProjectConfig[]) => {
    await Promise.all(
      list.map(async (proj) => {
        try {
          const status = await api.getGitStatus(proj.id);
          setGitStatuses((prev) => ({ ...prev, [proj.id]: status }));
        } catch {
          // ignore per-project error during background sidebar poll
        }
      })
    );
  }, []);

  // Initial load + Tauri event subscriptions
  useEffect(() => {
    let unlistenProgress: (() => void) | undefined;
    let unlistenLog: (() => void) | undefined;

    (async () => {
      try {
        unlistenProgress = await api.onSyncProgress((payload) => {
          setProgress(payload);
        });
        unlistenLog = await api.onSyncLog((payload) => {
          setLogs((prev) => [
            ...prev.slice(-1500),
            { id: logIdRef.current++, ...payload },
          ]);
        });
      } catch (e) {
        appendLocalLog("warn", `Подписка на события Tauri недоступна: ${String(e)}`);
      }

      void refreshDriveStatus();

      try {
        const list = await api.getProjects();
        setProjects(list);
        if (list.length > 0) {
          setSelectedId(list[0].id);
          void refreshAllGitStatuses(list);
        }
      } catch (e) {
        appendLocalLog("error", `Ошибка загрузки профилей: ${String(e)}`);
      } finally {
        setLoaded(true);
      }
    })();

    return () => {
      unlistenProgress?.();
      unlistenLog?.();
    };
  }, [appendLocalLog, refreshAllGitStatuses, refreshDriveStatus]);

  useEffect(() => {
    if (selectedId) {
      void refreshGitStatus(selectedId);
    }
  }, [selectedId, refreshGitStatus]);

  const runOperation = async (
    opName: string,
    fn: () => Promise<unknown>,
    refreshAfter = true
  ) => {
    if (activeOp) return;
    setActiveOp(opName);
    try {
      await fn();
    } catch (err) {
      appendLocalLog("error", String(err));
    } finally {
      setActiveOp(null);
      if (refreshAfter && selectedId) {
        void refreshGitStatus(selectedId);
      }
    }
  };

  const handleEmptyStatePickFolder = async () => {
    try {
      const picked = await api.pickDirectory("Выберите папку проекта");
      if (picked) {
        setAddModalInitialDir(picked);
        setAddModalOpen(true);
      }
    } catch (e) {
      appendLocalLog("error", `Не удалось открыть диалог выбора папки: ${String(e)}`);
    }
  };

  const handleOpenAddModal = () => {
    setAddModalInitialDir(null);
    setAddModalOpen(true);
  };

  const handleOpenDiff = async () => {
    if (!currentProject) return;
    setDiffModalOpen(true);
    setDiffLoading(true);
    try {
      const res = await api.getGitDiff(currentProject.id);
      setDiffData(res);
    } catch (e) {
      appendLocalLog("error", `Не удалось получить git diff: ${String(e)}`);
      setDiffData(null);
    } finally {
      setDiffLoading(false);
    }
  };

  const handleSaveProject = async (
    project: ProjectConfig,
    prepareOptions: PrepareWorkspaceOptions
  ) => {
    const updated = await api.saveProject(project);
    setProjects(updated);
    setSelectedId(project.id);
    appendLocalLog("success", `Профиль «${project.name}» сохранён в projects.json.`);

    if (
      prepareOptions.create_filter ||
      prepareOptions.create_agents_md ||
      prepareOptions.init_git
    ) {
      try {
        await api.prepareProjectWorkspace(project, prepareOptions);
      } catch (e) {
        appendLocalLog("warn", `Частичная ошибка авто-подготовки: ${String(e)}`);
      }
    }
    void refreshGitStatus(project.id);
  };

  const handleConfirmDeleteProject = async () => {
    if (!projectToDelete) return;
    const target = projectToDelete;
    setProjectToDelete(null);
    try {
      const updated = await api.deleteProject(target.id);
      setProjects(updated);
      if (selectedId === target.id) {
        setSelectedId(updated[0]?.id ?? "");
      }
    } catch (e) {
      appendLocalLog("error", `Не удалось удалить проект: ${String(e)}`);
    }
  };

  const handleBindDriveFolder = async (remoteBase: string) => {
    if (!currentProject) return;
    const updated = await api.bindGdriveFolder(currentProject.id, remoteBase);
    setProjects(updated);
  };

  const handleExportZip = async () => {
    if (!currentProject || activeOp) return;
    const defaultName = `${currentProject.id}-bundle.zip`;
    const outputPath = await api.saveZipFile(defaultName);
    if (!outputPath) return;

    setLastZipExport(null);
    await runOperation(
      "zip-export",
      async () => {
        const res = await api.exportProjectZip(currentProject.id, outputPath);
        setLastZipExport(res);
      },
      false
    );
  };

  const handleImportZip = async () => {
    if (activeOp) return;
    const zipPath = await api.pickZipFile();
    if (!zipPath) return;

    const targetParent = await api.pickDirectory(
      "Выберите папку, куда распаковать проект из ZIP"
    );
    if (!targetParent) return;

    await runOperation(
      "zip-import",
      async () => {
        const imported = await api.importProjectZip(zipPath, targetParent);
        const reloaded = await api.getProjects();
        setProjects(reloaded);
        setSelectedId(imported.id);
        void refreshAllGitStatuses(reloaded);
      },
      false
    );
  };

  const handleRevealZip = async () => {
    if (!lastZipExport) return;
    try {
      await api.revealInFolder(lastZipExport.output_path);
    } catch (e) {
      appendLocalLog("error", String(e));
    }
  };

  const handleOpenConfig = async () => {
    try {
      await api.openConfigFile();
      appendLocalLog("info", "Открыт файл конфигурации projects.json.");
    } catch (e) {
      appendLocalLog("error", String(e));
    }
  };

  const handleCommit = async (message: string) => {
    if (!currentProject) return;
    await runOperation("commit", () => api.gitCommit(currentProject.id, message));
  };

  const handleConfirmAction = async () => {
    const kind = confirmKind;
    setConfirmKind(null);
    if (!currentProject) return;
    if (kind === "undo") {
      await runOperation("undo", () => api.gitUndo(currentProject.id));
    } else if (kind === "clear") {
      await runOperation("clear", () => api.clearIncoming(currentProject.id), false);
    }
  };

  const busy = activeOp !== null;

  return (
    <div className="bg-subtle-grid relative flex h-screen w-screen flex-col overflow-hidden bg-[#0D0D0D] text-zinc-100">
      {/* Custom Frameless Dark Titlebar */}
      <Titlebar />

      {/* Main Content Area below Titlebar */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Ambient Emerald & Gold Radial Glows */}
        <div className="pointer-events-none fixed -top-32 left-48 h-[420px] w-[420px] rounded-full bg-[#0A3222]/30 blur-3xl" />
        <div className="pointer-events-none fixed -bottom-28 right-16 h-[360px] w-[360px] rounded-full bg-[#B89047]/10 blur-3xl" />

        {/* Left Glass Sidebar (always visible) */}
        <Sidebar
          projects={projects}
          selectedProjectId={currentProject?.id ?? ""}
          gitStatuses={gitStatuses}
          driveStatus={driveStatus}
          onSelectProject={setSelectedId}
          onRequestDeleteProject={setProjectToDelete}
          onOpenAddModal={handleOpenAddModal}
          onImportZip={() => void handleImportZip()}
          onOpenDriveExplorer={() => setDriveModalOpen(true)}
          onOpenConfig={() => void handleOpenConfig()}
          busy={busy}
        />

        {/* Right Airy Glass Workspace */}
        <main className="relative z-10 flex min-w-0 flex-1 flex-col overflow-y-auto pb-[56px]">
          {!loaded ? (
            <div className="flex flex-1 items-center justify-center text-xs text-zinc-500">
              Инициализация GWD Transit...
            </div>
          ) : projects.length === 0 ? (
            <EmptyState
              driveStatus={driveStatus}
              onPickFolder={() => void handleEmptyStatePickFolder()}
              onOpenDriveExplorer={() => setDriveModalOpen(true)}
              onImportZip={() => void handleImportZip()}
              busy={busy}
            />
          ) : (
            <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 p-6">
              {currentProject && (
                <WorkspaceToolbar
                  project={currentProject}
                  gitStatus={currentGitStatus}
                  gitLoading={gitLoading}
                  busy={busy}
                  activeOp={activeOp}
                  onRefreshGit={() => void refreshGitStatus(currentProject.id)}
                  onOpenDiffModal={() => void handleOpenDiff()}
                  onOpenDriveBind={() => setDriveModalOpen(true)}
                  onPush={() =>
                    void runOperation("push", () => api.pushProject(currentProject.id))
                  }
                  onPull={() =>
                    void runOperation("pull", () => api.pullProject(currentProject.id))
                  }
                  onDeploy={() =>
                    void runOperation("deploy", () =>
                      api.deployProject(currentProject.id)
                    )
                  }
                  onOpenCommit={() => setCommitModalOpen(true)}
                  onRequestUndo={() => setConfirmKind("undo")}
                  onRequestClearIncoming={() => setConfirmKind("clear")}
                  onExportZip={() => void handleExportZip()}
                />
              )}

              {/* ZIP Export Ready Glass Banner */}
              {lastZipExport && (
                <div className="dark-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[#B89047]/30 px-4 py-3 text-xs">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Archive className="h-4 w-4 shrink-0 text-[#B89047]" />
                    <span className="font-medium text-zinc-100 tabular-nums">
                      ZIP готов ({lastZipExport.size_text}, {lastZipExport.file_count} файлов):
                    </span>
                    <span className="truncate font-mono text-[11px] text-zinc-400">
                      {lastZipExport.output_path}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleRevealZip()}
                      className="inline-flex h-7 items-center gap-1.5 rounded-xl bg-[#0A3222] px-3 text-[11px] font-medium text-emerald-50 ring-1 ring-emerald-400/25 transition hover:bg-[#0E442E]"
                    >
                      <FolderOpen className="h-3.5 w-3.5 text-[#B89047]" />
                      <span>Открыть папку</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLastZipExport(null)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.08] hover:text-zinc-200"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <TelemetryCard busy={busy} progress={progress} />
            </div>
          )}
        </main>
      </div>

      {/* Collapsible Bottom Glass Console Drawer */}
      <ConsoleLog logs={logs} onClear={() => setLogs([])} />

      {/* Modals */}
      <DriveExplorerModal
        open={driveModalOpen}
        driveStatus={driveStatus}
        activeProjectName={currentProject?.name}
        onRefreshDriveStatus={refreshDriveStatus}
        onSelectFolder={currentProject ? handleBindDriveFolder : undefined}
        onClose={() => setDriveModalOpen(false)}
      />

      <GitDiffModal
        open={diffModalOpen}
        projectName={currentProject?.name ?? ""}
        diff={diffData}
        loading={diffLoading}
        onRefresh={() => void handleOpenDiff()}
        onClose={() => setDiffModalOpen(false)}
      />

      <AddProjectModal
        open={addModalOpen}
        initialDir={addModalInitialDir}
        onClose={() => {
          setAddModalOpen(false);
          setAddModalInitialDir(null);
        }}
        onSave={handleSaveProject}
      />

      <CommitModal
        open={commitModalOpen}
        projectName={currentProject?.name ?? ""}
        onClose={() => setCommitModalOpen(false)}
        onConfirm={handleCommit}
      />

      <ConfirmModal
        open={confirmKind === "undo"}
        title="Откатить локальные правки?"
        description="Будут выполнены git reset --hard HEAD и git clean -fd (строго без флага -x, поэтому .env, .venv, node_modules, target и базы данных останутся нетронутыми). Несохранённые правки кода будут удалены."
        confirmLabel="Откатить (Reset + Clean)"
        onCancel={() => setConfirmKind(null)}
        onConfirm={() => void handleConfirmAction()}
      />

      <ConfirmModal
        open={confirmKind === "clear"}
        title="Очистить папку incoming на Диске?"
        description={`Все файлы внутри ${currentProject?.remote_base ?? ""}/incoming будут удалены через rclone delete.`}
        confirmLabel="Очистить Incoming"
        onCancel={() => setConfirmKind(null)}
        onConfirm={() => void handleConfirmAction()}
      />

      <ConfirmModal
        open={projectToDelete !== null}
        title="Удалить проект из списка?"
        description={`Профиль «${projectToDelete?.name ?? ""}» будет удалён из projects.json, а его временный кэш снапшотов очищен. Исходные файлы на диске ПК затронуты не будут.`}
        confirmLabel="Удалить профиль"
        onCancel={() => setProjectToDelete(null)}
        onConfirm={() => void handleConfirmDeleteProject()}
      />
    </div>
  );
};

export default App;