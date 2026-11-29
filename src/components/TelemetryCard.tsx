import React from "react";
import { SecretLoader } from "./SecretLoader";
import type { SyncProgressEvent } from "../types";

interface TelemetryCardProps {
  progress: SyncProgressEvent;
  busy?: boolean;
}

export const TelemetryCard: React.FC<TelemetryCardProps> = ({
  progress,
  busy = false,
}) => {
  const isRunning = progress.active || busy;
  const pct =
    progress.percent !== null
      ? Math.max(0, Math.min(100, Math.round(progress.percent)))
      : 0;

  return (
    <section className="dark-glass rounded-3xl p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {isRunning ? (
            <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-2xl bg-[#0D0D0D]/80 px-1.5 py-1 ring-1 ring-white/[0.08]">
              <SecretLoader trigger={isRunning} className="h-12 w-22" />
            </div>
          ) : (
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#B89047]/60" />
          )}

          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-zinc-100">
              {progress.stage}
            </div>
            {isRunning && (
              <div className="mt-0.5 text-[11px] text-zinc-400">
                Синхронизация и сборка контекста...
              </div>
            )}
          </div>
        </div>

        <span className="font-mono text-xs font-semibold text-[#B89047] tabular-nums">
          {progress.indeterminate ? "•••" : `${pct}%`}
        </span>
      </div>

      {/* Progress Track */}
      <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
        {progress.indeterminate ? (
          <div className="h-full w-2/5 animate-indeterminate rounded-full bg-gradient-to-r from-[#0A3222] via-emerald-400 to-[#B89047]" />
        ) : (
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0A3222] via-emerald-400 to-[#B89047] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        )}
      </div>

      {/* Metrics Footer */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-zinc-400 tabular-nums">
        <span>
          Файлы:{" "}
          <strong className="font-medium text-zinc-200">
            {progress.total_transfers > 0
              ? `${progress.transfers} / ${progress.total_transfers}`
              : progress.transfers > 0
                ? progress.transfers
                : "—"}
          </strong>
        </span>
        <span>
          Скорость:{" "}
          <strong className="font-medium text-zinc-200">
            {progress.speed_text}
          </strong>
        </span>
        <span>
          Осталось:{" "}
          <strong className="font-medium text-zinc-200">
            {progress.eta_text}
          </strong>
        </span>
      </div>
    </section>
  );
};