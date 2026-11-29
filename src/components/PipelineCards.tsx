import React from "react";
import {
  Archive,
  DownloadCloud,
  FolderInput,
  GitCommitHorizontal,
  Rocket,
  RotateCcw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { ProjectConfig } from "../types";

interface PipelineCardsProps {
  project: ProjectConfig | null;
  busy: boolean;
  activeOp: string | null;
  onPush: () => void;
  onPull: () => void;
  onDeploy: () => void;
  onOpenCommit: () => void;
  onRequestUndo: () => void;
  onRequestClearIncoming: () => void;
  onExportZip: () => void;
  onImportZip: () => void;
}

export const PipelineCards: React.FC<PipelineCardsProps> = ({
  project,
  busy,
  activeOp,
  onPush,
  onPull,
  onDeploy,
  onOpenCommit,
  onRequestUndo,
  onRequestClearIncoming,
  onExportZip,
  onImportZip,
}) => {
  const disabled = busy || !project;

  return (
    <section className="flex flex-col gap-2.5">
      {/* Primary 3-step pipeline cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {/* 1. Push (ONLY button with #DC2626 accent) */}
        <div className="flex flex-col justify-between rounded-xl border border-[#22222A] bg-[#111114] p-4">
          <div className="mb-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                Шаг 01 · Outbound
              </span>
              <UploadCloud className="h-4 w-4 text-zinc-400" />
            </div>
            <h2 className="mt-1 text-sm font-semibold text-zinc-100">
              Push на Диск
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Сборка <code className="font-mono text-zinc-300">PROJECT_SNAPSHOT.txt</code> и{" "}
              <code className="font-mono text-zinc-300">PROJECT_MAP.md</code> в tmp +{" "}
              <code className="font-mono text-zinc-300">rclone sync</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={onPush}
            disabled={disabled}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#B91C1C] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <UploadCloud className="h-4 w-4" />
            <span>
              {activeOp === "push"
                ? "Отправка на Диск..."
                : "1. Отправить на Диск (Push)"}
            </span>
          </button>
        </div>

        {/* 2. Pull (Graphite) */}
        <div className="flex flex-col justify-between rounded-xl border border-[#22222A] bg-[#111114] p-4">
          <div className="mb-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                Шаг 02 · Inbound
              </span>
              <DownloadCloud className="h-4 w-4 text-zinc-400" />
            </div>
            <h2 className="mt-1 text-sm font-semibold text-zinc-100">
              Pull правок
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Проверка чистоты Git, загрузка из{" "}
              <code className="font-mono text-zinc-300">incoming/</code> и сводка{" "}
              <code className="font-mono text-zinc-300">git diff --stat</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={onPull}
            disabled={disabled}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#22222A] bg-[#18181D] px-4 text-xs font-medium text-zinc-100 transition hover:border-zinc-600 hover:bg-[#202028] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <DownloadCloud className="h-4 w-4 text-zinc-300" />
            <span>
              {activeOp === "pull" ? "Загрузка правок..." : "2. Pull правок"}
            </span>
          </button>
        </div>

        {/* 3. Build & Deploy (Graphite) */}
        <div className="flex flex-col justify-between rounded-xl border border-[#22222A] bg-[#111114] p-4">
          <div className="mb-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                Шаг 03 · Pipeline
              </span>
              <Rocket className="h-4 w-4 text-zinc-400" />
            </div>
            <h2 className="mt-1 text-sm font-semibold text-zinc-100">
              Собрать и деплой
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              {project && project.deploy_steps.length > 0
                ? `${project.py_check_dir ? "py_compile + " : ""}${project.deploy_steps.length} шаг(а) деплоя из профиля.`
                : "Проверка py_compile и последовательный запуск deploy_steps."}
            </p>
          </div>
          <button
            type="button"
            onClick={onDeploy}
            disabled={disabled}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#22222A] bg-[#18181D] px-4 text-xs font-medium text-zinc-100 transition hover:border-zinc-600 hover:bg-[#202028] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Rocket className="h-4 w-4 text-zinc-300" />
            <span>
              {activeOp === "deploy"
                ? "Выполняется деплой..."
                : "3. Собрать и деплой"}
            </span>
          </button>
        </div>
      </div>

      {/* Secondary row: Version Control, Buffer & Offline ZIP Transfer */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <button
          type="button"
          onClick={onOpenCommit}
          disabled={disabled}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-[#22222A] bg-[#18181D] px-3 text-xs font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-[#202028] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <GitCommitHorizontal className="h-4 w-4 text-emerald-400" />
          <span>Сохранить в Git</span>
        </button>

        <button
          type="button"
          onClick={onRequestUndo}
          disabled={disabled}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-[#22222A] bg-[#18181D] px-3 text-xs font-medium text-zinc-200 transition hover:border-amber-500/50 hover:bg-[#202028] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5 text-amber-400" />
          <span>Откатить правки</span>
        </button>

        <button
          type="button"
          onClick={onRequestClearIncoming}
          disabled={disabled}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-[#22222A] bg-[#18181D] px-3 text-xs font-medium text-zinc-200 transition hover:border-zinc-500 hover:bg-[#202028] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5 text-zinc-400" />
          <span>Очистить Incoming</span>
        </button>

        <button
          type="button"
          onClick={onExportZip}
          disabled={disabled}
          title="Упаковать чистые исходники + снапшот в ZIP для почты или мессенджера"
          className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-[#22222A] bg-[#18181D] px-3 text-xs font-medium text-zinc-200 transition hover:border-sky-500/50 hover:bg-[#202028] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Archive className="h-3.5 w-3.5 text-sky-400" />
          <span>
            {activeOp === "zip-export" ? "Упаковка..." : "Упаковать в ZIP"}
          </span>
        </button>

        <button
          type="button"
          onClick={onImportZip}
          disabled={busy}
          title="Распаковать ZIP-архив проекта и автоматически добавить его в GWD Transit"
          className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-[#22222A] bg-[#18181D] px-3 text-xs font-medium text-zinc-200 transition hover:border-sky-500/50 hover:bg-[#202028] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FolderInput className="h-3.5 w-3.5 text-sky-400" />
          <span>
            {activeOp === "zip-import" ? "Импорт..." : "Импорт из ZIP"}
          </span>
        </button>
      </div>
    </section>
  );
};
