import React from "react";
import type { SyncProgressEvent } from "../types";

interface TelemetryCardProps {
  progress: SyncProgressEvent;
}

export const TelemetryCard: React.FC<TelemetryCardProps> = ({ progress }) => {
  const pct =
    progress.percent !== null ? Math.min(100, Math.max(0, progress.percent)) : null;

  const filesText =
    progress.total_transfers > 0
      ? `${progress.transfers} / ${progress.total_transfers}`
      : progress.transfers > 0
        ? `${progress.transfers}`
        : "—";

  return (
    <section className="dark-glass rounded-2xl px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              progress.active
                ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)] animate-pulse"
                : "bg-[#B89047]/60"
            }`}
          />
          <span className="truncate text-xs font-medium text-zinc-200">
            {progress.stage}
          </span>
        </div>

        <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#D4AF6A]">
          {pct !== null
            ? `${pct.toFixed(0)}%`
            : progress.indeterminate
              ? "…"
              : "0%"}
        </span>
      </div>

      {/* Emerald-to-Gold Progress Bar */}
      <div className="relative mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
        {progress.indeterminate ? (
          <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-[#0A3222] via-emerald-400 to-[#B89047] animate-indeterminate" />
        ) : (
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0A3222] via-emerald-500 to-[#B89047] transition-all duration-300 ease-out"
            style={{ width: `${pct ?? 0}%` }}
          />
        )}
      </div>

      {/* Monospace Metrics */}
      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-2.5 font-mono text-[11px] tabular-nums text-zinc-400">
        <div>
          <span className="text-zinc-500">Файлы: </span>
          <span className="text-zinc-200">{filesText}</span>
        </div>
        <div className="text-center">
          <span className="text-zinc-500">Скорость: </span>
          <span className="text-zinc-200">{progress.speed_text || "—"}</span>
        </div>
        <div className="text-right">
          <span className="text-zinc-500">Осталось: </span>
          <span className="text-zinc-200">{progress.eta_text || "—"}</span>
        </div>
      </div>
    </section>
  );
};
