import React from "react";
import {
  Cloud,
  FolderInput,
  Plus,
  Settings2,
  Trash2,
} from "lucide-react";
import type { DriveStatus, GitStatusResult, ProjectConfig } from "../types";

interface SidebarProps {
  projects: ProjectConfig[];
  selectedProjectId: string;
  gitStatuses: Record<string, GitStatusResult | undefined>;
  driveStatus: DriveStatus | null;
  onSelectProject: (id: string) => void;
  onRequestDeleteProject: (project: ProjectConfig) => void;
  onOpenAddModal: () => void;
  onImportZip: () => void;
  onOpenDriveExplorer: () => void;
  onOpenConfig: () => void;
  busy: boolean;
}

function getStatusDot(status?: GitStatusResult): { color: string; title: string } {
  if (!status) {
    return { color: "bg-zinc-600", title: "Проверка Git..." };
  }
  if (!status.exists) {
    return { color: "bg-red-500", title: "Папка не найдена" };
  }
  if (!status.is_repo) {
    return { color: "bg-zinc-600", title: "Не Git-репозиторий" };
  }
  if (status.clean) {
    return { color: "bg-emerald-400", title: "Git: чисто" };
  }
  return {
    color: "bg-[#B89047]",
    title: `Git: ${status.changed_count} изм.`,
  };
}

export const Sidebar: React.FC<SidebarProps> = ({
  projects,
  selectedProjectId,
  gitStatuses,
  driveStatus,
  onSelectProject,
  onRequestDeleteProject,
  onOpenAddModal,
  onImportZip,
  onOpenDriveExplorer,
  onOpenConfig,
  busy,
}) => {
  return (
    <aside className="dark-glass-strong relative z-10 flex h-full w-[248px] shrink-0 flex-col border-y-0 border-l-0 border-r border-white/[0.08] select-none">
      {/* Top Brand Header */}
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-xl bg-[#0A3222] ring-1 ring-[#B89047]/40 shadow-md shadow-[#0A3222]/50">
            <span className="mb-0.5 h-0.5 w-3.5 rounded-full bg-[#B89047]" />
            <span className="font-mono text-[10px] font-bold leading-none text-emerald-50">
              GWD
            </span>
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate font-serif text-lg font-semibold tracking-tight text-zinc-50">
              GWD Transit
            </div>
            <div className="truncate text-[10px] uppercase tracking-widest text-[#B89047]">
              Cloud Code Bridge
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenConfig}
          title="Открыть projects.json"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/[0.06] hover:text-zinc-200"
        >
          <Settings2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Google Drive Status & Explorer Card */}
      <div className="border-b border-white/[0.08] p-3">
        <div className="rounded-2xl bg-white/[0.03] p-3 ring-1 ring-white/[0.06]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  driveStatus?.connected
                    ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]"
                    : "bg-[#B89047]"
                }`}
              />
              <span className="truncate text-[11px] font-medium text-zinc-200">
                {driveStatus?.connected
                  ? `Диск (${driveStatus.remote_name}:)`
                  : "Google Диск"}
              </span>
            </div>
            {driveStatus?.connected && driveStatus.used_space !== "—" && (
              <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#B89047]">
                {driveStatus.used_space}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenDriveExplorer}
            disabled={busy}
            className="mt-2.5 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-xl bg-white/[0.05] px-2.5 text-[11px] font-medium text-zinc-200 ring-1 ring-white/[0.08] transition hover:bg-[#0A3222]/60 hover:text-emerald-50 hover:ring-emerald-400/25 disabled:opacity-50"
          >
            <Cloud className="h-3.5 w-3.5 text-[#B89047]" />
            <span>
              {driveStatus?.connected
                ? "Обзор Диска"
                : "Подключить Google Диск"}
            </span>
          </button>
        </div>
      </div>

      {/* Projects Section Label */}
      <div className="flex items-center justify-between px-4 pt-3.5 pb-1.5">
        <span className="text-[10px] font-medium uppercase tracking-widest text-zinc-500">
          Проекты
        </span>
        <span className="font-mono text-[10px] tabular-nums text-zinc-600">
          {projects.length}
        </span>
      </div>

      {/* Project List with Hover Delete */}
      <nav className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-2 space-y-1">
        {projects.length === 0 ? (
          <div className="rounded-xl px-3 py-4 text-center text-[11px] text-zinc-600">
            Нет подключённых проектов
          </div>
        ) : (
          projects.map((project) => {
            const active = project.id === selectedProjectId;
            const dot = getStatusDot(gitStatuses[project.id]);
            return (
              <div
                key={project.id}
                className={`group relative flex items-center rounded-xl transition ${
                  active
                    ? "bg-[#0A3222]/80 text-emerald-50 ring-1 ring-emerald-400/25 shadow-md shadow-[#0A3222]/30"
                    : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectProject(project.id)}
                  disabled={busy && !active}
                  className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span
                    title={dot.title}
                    className={`h-2 w-2 shrink-0 rounded-full ${dot.color}`}
                  />
                  <div className="min-w-0 flex-1 pr-5">
                    <div className="truncate text-xs font-medium leading-snug">
                      {project.name}
                    </div>
                    <div
                      className={`truncate font-mono text-[10px] ${
                        active ? "text-emerald-200/70" : "text-zinc-500"
                      }`}
                    >
                      {project.id}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRequestDeleteProject(project);
                  }}
                  disabled={busy}
                  title="Удалить профиль из списка (файлы на ПК останутся)"
                  className="absolute right-2 inline-flex h-6 w-6 items-center justify-center rounded-lg text-zinc-500 opacity-0 transition hover:bg-red-500/20 hover:text-red-300 group-hover:opacity-100 disabled:pointer-events-none"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })
        )}
      </nav>

      {/* Bottom Actions */}
      <div className="border-t border-white/[0.08] p-2.5 space-y-1.5">
        <button
          type="button"
          onClick={onOpenAddModal}
          disabled={busy}
          className="flex h-9 w-full items-center gap-2 rounded-xl bg-white/[0.04] px-3 text-xs font-medium text-zinc-200 ring-1 ring-white/[0.06] transition hover:bg-[#0A3222]/60 hover:text-emerald-50 hover:ring-emerald-400/20 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5 text-[#B89047]" />
          <span>Добавить папку</span>
        </button>

        <button
          type="button"
          onClick={onImportZip}
          disabled={busy}
          className="flex h-8 w-full items-center gap-2 rounded-xl px-3 text-xs font-medium text-zinc-400 transition hover:bg-white/[0.05] hover:text-zinc-200 disabled:opacity-50"
        >
          <FolderInput className="h-3.5 w-3.5 text-zinc-500" />
          <span>Импорт из ZIP</span>
        </button>
      </div>
    </aside>
  );
};
