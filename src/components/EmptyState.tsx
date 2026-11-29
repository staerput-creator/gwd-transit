import React from "react";
import { Cloud, FolderInput, FolderOpen } from "lucide-react";
import type { DriveStatus } from "../types";

interface EmptyStateProps {
  driveStatus: DriveStatus | null;
  onPickFolder: () => void;
  onOpenDriveExplorer: () => void;
  onImportZip: () => void;
  busy: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  driveStatus,
  onPickFolder,
  onOpenDriveExplorer,
  onImportZip,
  busy,
}) => {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <div className="dark-glass relative w-full max-w-lg rounded-3xl p-9 text-center shadow-2xl">
        {/* Subtle gold top accent line */}
        <div className="mx-auto mb-6 h-px w-16 bg-gradient-to-r from-transparent via-[#B89047] to-transparent" />

        {/* Emerald & Gold emblem */}
        <div className="mx-auto mb-5 flex h-14 w-14 flex-col items-center justify-center rounded-2xl bg-[#0A3222] ring-1 ring-[#B89047]/40 shadow-lg shadow-[#0A3222]/50">
          <span className="mb-1 h-0.5 w-5 rounded-full bg-[#B89047]" />
          <span className="font-mono text-xs font-bold tracking-wider text-emerald-50">
            GWD
          </span>
        </div>

        <h2 className="font-serif text-3xl font-semibold tracking-tight text-zinc-50">
          Чистое пространство для ваших проектов
        </h2>
        <p className="mx-auto mt-3 max-w-sm text-xs leading-relaxed text-zinc-400">
          Подключите локальный репозиторий в один клик — GWD Transit сам определит
          стек, настроит строгий фильтр исходников и свяжет его с Google Диском.
        </p>

        {/* Primary & Secondary Actions */}
        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onPickFolder}
            disabled={busy}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#0A3222] px-5 text-xs font-semibold text-emerald-50 ring-1 ring-emerald-400/20 shadow-xl shadow-[#0A3222]/40 transition hover:bg-[#0E442E] active:scale-[0.99] disabled:opacity-50"
          >
            <FolderOpen className="h-4 w-4 text-[#B89047]" />
            <span>Выбрать папку проекта</span>
          </button>

          <button
            type="button"
            onClick={onOpenDriveExplorer}
            disabled={busy}
            className="dark-glass inline-flex h-11 items-center justify-center gap-2 rounded-2xl px-5 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.08] active:scale-[0.99] disabled:opacity-50"
          >
            <Cloud className="h-4 w-4 text-[#B89047]" />
            <span>
              {driveStatus?.connected
                ? `Обзор Диска (${driveStatus.remote_name}:)`
                : "Подключить Google Диск"}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onImportZip}
          disabled={busy}
          className="mt-5 inline-flex items-center gap-1.5 text-[11px] text-zinc-500 transition hover:text-[#B89047]"
        >
          <FolderInput className="h-3.5 w-3.5" />
          <span>Или импортировать проект из чистого ZIP-архива</span>
        </button>
      </div>
    </div>
  );
};
