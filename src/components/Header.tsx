import React from "react";
import {
  ChevronDown,
  FileCode2,
  GitBranch,
  Plus,
  RefreshCw,
  Settings2,
} from "lucide-react";
import type { GitStatusResult, ProjectConfig } from "../types";

interface HeaderProps {
  projects: ProjectConfig[];
  selectedProjectId: string;
  onSelectProject: (id: string) => void;
  onOpenAddModal: () => void;
  onOpenConfig: () => void;
  gitStatus: GitStatusResult | null;
  gitLoading: boolean;
  onRefreshGit: () => void;
  onOpenDiffModal: () => void;
  busy: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  projects,
  selectedProjectId,
  onSelectProject,
  onOpenAddModal,
  onOpenConfig,
  gitStatus,
  gitLoading,
  onRefreshGit,
  onOpenDiffModal,
  busy,
}) => {
  const statusDotClass = !gitStatus || !gitStatus.exists || !gitStatus.is_repo
    ? "bg-zinc-500"
    : gitStatus.clean
      ? "bg-emerald-500"
      : "bg-amber-400";

  const statusTextClass = !gitStatus || !gitStatus.exists || !gitStatus.is_repo
    ? "text-zinc-400"
    : gitStatus.clean
      ? "text-emerald-400"
      : "text-amber-300";

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#22222A] bg-[#111114] px-4 py-3">
      {/* Brand + Project Selector */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2.5 pr-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2A2A34] bg-[#18181D] shadow-inner">
            <span className="font-mono text-xs font-bold tracking-tight text-zinc-100">
              GWD
            </span>
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
                GWD Transit
              </h1>
              <span className="rounded bg-[#18181D] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 border border-[#22222A]">
                v0.1
              </span>
            </div>
            <p className="text-[11px] text-zinc-500">AI Context &amp; Sync Bridge</p>
          </div>
        </div>

        <div className="h-6 w-px bg-[#22222A] hidden sm:block" />

        {/* Project Select */}
        <div className="relative">
          <select
            value={selectedProjectId}
            onChange={(e) => onSelectProject(e.target.value)}
            disabled={busy || projects.length === 0}
            className="h-9 min-w-[230px] max-w-[320px] appearance-none rounded-lg border border-[#22222A] bg-[#18181D] pl-3 pr-9 text-xs font-medium text-zinc-100 transition hover:border-zinc-600 focus:border-zinc-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id} className="bg-[#111114] text-zinc-100">
                {p.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        </div>

        {/* + New Project */}
        <button
          type="button"
          onClick={onOpenAddModal}
          disabled={busy}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#22222A] bg-[#18181D] px-3 text-xs font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-[#202028] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5 text-zinc-400" />
          <span>Новый проект</span>
        </button>

        {/* Open Config */}
        <button
          type="button"
          onClick={onOpenConfig}
          title="Открыть projects.json"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#22222A] bg-[#18181D] px-3 text-xs font-medium text-zinc-300 transition hover:border-zinc-600 hover:bg-[#202028]"
        >
          <Settings2 className="h-3.5 w-3.5 text-zinc-400" />
          <span>Конфиг</span>
        </button>
      </div>

      {/* Right side: Clickable Git Status Badge */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenDiffModal}
          disabled={!gitStatus?.is_repo}
          title="Открыть просмотр изменений (Git Diff Viewer)"
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#22222A] bg-[#18181D] px-3 text-xs transition hover:border-zinc-600 hover:bg-[#202028] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className={`h-2 w-2 rounded-full ${statusDotClass}`} />
          {gitStatus?.branch && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-400">
              <GitBranch className="h-3 w-3" />
              {gitStatus.branch}
            </span>
          )}
          <span className={`font-medium ${statusTextClass}`}>
            {gitStatus ? gitStatus.summary : "Проверка Git..."}
          </span>
          {gitStatus?.is_repo && (
            <FileCode2 className="ml-0.5 h-3.5 w-3.5 text-zinc-500" />
          )}
        </button>

        <button
          type="button"
          onClick={onRefreshGit}
          disabled={gitLoading}
          title="Обновить статус Git"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#22222A] bg-[#18181D] text-zinc-400 transition hover:border-zinc-600 hover:text-zinc-200 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${gitLoading ? "animate-spin" : ""}`} />
        </button>
      </div>
    </header>
  );
};
