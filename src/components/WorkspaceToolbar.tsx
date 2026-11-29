import React from "react";
import {
  Archive,
  Cloud,
  DownloadCloud,
  FileCode2,
  GitBranch,
  GitCommitHorizontal,
  RefreshCw,
  Rocket,
  RotateCcw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { GitStatusResult, ProjectConfig } from "../types";

interface WorkspaceToolbarProps {
  project: ProjectConfig;
  gitStatus: GitStatusResult | null;
  gitLoading: boolean;
  busy: boolean;
  activeOp: string | null;
  onRefreshGit: () => void;
  onOpenDiffModal: () => void;
  onOpenDriveBind: () => void;
  onPush: () => void;
  onPull: () => void;
  onDeploy: () => void;
  onOpenCommit: () => void;
  onRequestUndo: () => void;
  onRequestClearIncoming: () => void;
  onExportZip: () => void;
}

export const WorkspaceToolbar: React.FC<WorkspaceToolbarProps> = ({
  project,
  gitStatus,
  gitLoading,
  busy,
  activeOp,
  onRefreshGit,
  onOpenDiffModal,
  onOpenDriveBind,
  onPush,
  onPull,
  onDeploy,
  onOpenCommit,
  onRequestUndo,
  onRequestClearIncoming,
  onExportZip,
}) => {
  const statusDotClass =
    !gitStatus || !gitStatus.exists || !gitStatus.is_repo
      ? "bg-zinc-500"
      : gitStatus.clean
        ? "bg-emerald-400"
        : "bg-[#B89047]";

  const statusTextClass =
    !gitStatus || !gitStatus.exists || !gitStatus.is_repo
      ? "text-zinc-400"
      : gitStatus.clean
        ? "text-emerald-300"
        : "text-[#D4AF6A]";

  return (
    <div className="space-y-4">
      {/* Project Header Glass Card */}
      <header className="dark-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-4">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="truncate font-serif text-2xl font-semibold tracking-tight text-zinc-50">
              {project.name}
            </h1>
            {project.strict_source_only && (
              <span className="shrink-0 rounded-full bg-[#0A3222]/80 px-2.5 py-0.5 text-[10px] font-medium text-emerald-300 ring-1 ring-emerald-400/20">
                Strict Source
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-zinc-400">
            <span className="truncate">{project.project_dir}</span>
            <span className="text-zinc-600">→</span>
            <button
              type="button"
              onClick={onOpenDriveBind}
              disabled={busy}
              title="Изменить папку на Google Диске через встроенный проводник"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2 py-0.5 text-[#D4AF6A] ring-1 ring-[#B89047]/25 transition hover:bg-[#B89047]/15 disabled:opacity-50"
            >
              <Cloud className="h-3 w-3 text-[#B89047]" />
              <span className="truncate">{project.remote_base}</span>
            </button>
          </div>
        </div>

        {/* Right: Clickable Git Diff Badge */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenDiffModal}
            disabled={!gitStatus?.is_repo}
            title="Открыть Git Diff Viewer"
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-white/[0.05] px-3 text-xs ring-1 ring-white/[0.08] transition hover:bg-white/[0.1] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className={`h-2 w-2 rounded-full ${statusDotClass}`} />
            {gitStatus?.branch && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-400">
                <GitBranch className="h-3 w-3" />
                {gitStatus.branch}
              </span>
            )}
            <span className={`font-medium tabular-nums ${statusTextClass}`}>
              {gitStatus ? gitStatus.summary : "Git..."}
            </span>
            {gitStatus?.is_repo && (
              <FileCode2 className="h-3.5 w-3.5 text-zinc-400" />
            )}
          </button>

          <button
            type="button"
            onClick={onRefreshGit}
            disabled={gitLoading}
            title="Обновить статус Git"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.04] text-zinc-400 ring-1 ring-white/[0.08] transition hover:bg-white/[0.08] hover:text-zinc-100 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${gitLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </header>

      {/* 3 Airy Glass Pipeline Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* 1. Push (Oxford Emerald #0A3222 + Gold Indicator) */}
        <button
          type="button"
          onClick={onPush}
          disabled={busy}
          className="group flex flex-col justify-between rounded-2xl bg-[#0A3222] p-5 text-left ring-1 ring-emerald-400/25 shadow-xl shadow-[#0A3222]/40 transition hover:bg-[#0E442E] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <div className="flex w-full items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-emerald-200/80">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B89047]" />
              01 · Outbound
            </span>
            <UploadCloud className="h-5 w-5 text-[#B89047] transition group-hover:-translate-y-0.5" />
          </div>
          <div className="mt-4">
            <div className="text-sm font-semibold text-emerald-50">
              {activeOp === "push" ? "Отправка кода..." : "Отправить код (Push)"}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-emerald-100/70">
              Сборка снапшота в tmp + строгий{" "}
              <code className="font-mono text-emerald-100">rclone sync</code> на
              Диск.
            </p>
          </div>
        </button>

        {/* 2. Pull (Dark Glass) */}
        <button
          type="button"
          onClick={onPull}
          disabled={busy}
          className="dark-glass group flex flex-col justify-between rounded-2xl p-5 text-left transition hover:bg-white/[0.06] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <div className="flex w-full items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
              02 · Inbound
            </span>
            <DownloadCloud className="h-5 w-5 text-zinc-400 transition group-hover:translate-y-0.5 group-hover:text-emerald-300" />
          </div>
          <div className="mt-4">
            <div className="text-sm font-semibold text-zinc-100">
              {activeOp === "pull" ? "Загрузка правок..." : "Забрать правки (Pull)"}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Проверка чистоты Git, копирование из{" "}
              <code className="font-mono text-zinc-300">incoming/</code> и{" "}
              <code className="font-mono text-zinc-300">git diff</code>.
            </p>
          </div>
        </button>

        {/* 3. Deploy / Check (Dark Glass) */}
        <button
          type="button"
          onClick={onDeploy}
          disabled={busy}
          className="dark-glass group flex flex-col justify-between rounded-2xl p-5 text-left transition hover:bg-white/[0.06] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <div className="flex w-full items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
              03 · Pipeline
            </span>
            <Rocket className="h-5 w-5 text-zinc-400 transition group-hover:text-[#B89047]" />
          </div>
          <div className="mt-4">
            <div className="text-sm font-semibold text-zinc-100">
              {activeOp === "deploy"
                ? "Выполняется сборка..."
                : "Собрать / Проверить (Deploy)"}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              {project.deploy_steps.length > 0
                ? `${project.py_check_dir ? "py_compile + " : ""}${project.deploy_steps.length} шаг(а) сборки из профиля.`
                : "Проверка py_compile и выполнение deploy_steps."}
            </p>
          </div>
        </button>
      </div>

      {/* Compact Glass Utility Pill Bar */}
      <div className="dark-glass flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenCommit}
            disabled={busy}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.07] disabled:opacity-40"
          >
            <GitCommitHorizontal className="h-3.5 w-3.5 text-emerald-400" />
            <span>Сохранить в Git</span>
          </button>

          <button
            type="button"
            onClick={onRequestUndo}
            disabled={busy}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.07] disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#B89047]" />
            <span>Откатить правки</span>
          </button>

          <button
            type="button"
            onClick={onRequestClearIncoming}
            disabled={busy}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-zinc-400 transition hover:bg-white/[0.07] hover:text-zinc-200 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Очистить Incoming</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onExportZip}
          disabled={busy}
          className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-white/[0.05] px-3.5 text-xs font-medium text-zinc-100 ring-1 ring-white/[0.08] transition hover:bg-[#0A3222]/60 hover:ring-emerald-400/25 disabled:opacity-40"
        >
          <Archive className="h-3.5 w-3.5 text-[#B89047]" />
          <span>
            {activeOp === "zip-export" ? "Упаковка ZIP..." : "Упаковать в ZIP"}
          </span>
        </button>
      </div>
    </div>
  );
};
