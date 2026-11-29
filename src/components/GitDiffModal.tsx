import React, { useState } from "react";
import { Check, Copy, FileDiff, RefreshCw, X } from "lucide-react";
import type { GitDiffResult } from "../types";

interface GitDiffModalProps {
  open: boolean;
  projectName: string;
  diff: GitDiffResult | null;
  loading: boolean;
  onRefresh: () => void;
  onClose: () => void;
}

function classifyDiffLine(line: string): string {
  if (line.startsWith("diff --git") || line.startsWith("index ")) {
    return "bg-white/[0.03] text-zinc-200 font-semibold border-t border-white/[0.06] mt-2 pt-1";
  }
  if (line.startsWith("@@")) {
    return "bg-sky-950/40 text-sky-400";
  }
  if (line.startsWith("+++") || line.startsWith("---")) {
    return "text-zinc-400 font-medium";
  }
  if (line.startsWith("+")) {
    return "bg-emerald-950/35 text-emerald-400";
  }
  if (line.startsWith("-")) {
    return "bg-red-950/35 text-red-400";
  }
  return "text-zinc-400";
}

export const GitDiffModal: React.FC<GitDiffModalProps> = ({
  open,
  projectName,
  diff,
  loading,
  onRefresh,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const diffLines = diff?.diff_text ? diff.diff_text.split("\n") : [];

  const handleCopy = async () => {
    if (!diff) return;
    const combined = [diff.status_short, diff.diff_text]
      .filter(Boolean)
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(combined);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex h-[82vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-[#111114] ring-1 ring-white/[0.08] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <FileDiff className="h-4 w-4 text-sky-400" />
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">
                Git Diff · {projectName}
              </h3>
              <p className="text-[11px] tabular-nums text-zinc-500">
                {diff
                  ? diff.changed_count > 0
                    ? `Изменено файлов: ${diff.changed_count}`
                    : "Рабочая директория чиста"
                  : "Загрузка..."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!diff || (!diff.status_short && !diff.diff_text)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md bg-[#18181C] px-2.5 text-xs text-zinc-300 ring-1 ring-white/[0.06] transition hover:bg-[#202026] disabled:opacity-40"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Скопировано</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Копировать</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-100 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-[#09090B] p-4 font-mono text-[12px]">
          {loading ? (
            <div className="flex h-full items-center justify-center text-zinc-500">
              Получение git status и git diff...
            </div>
          ) : !diff || (!diff.status_short && !diff.diff_text) ? (
            <div className="flex h-full items-center justify-center text-emerald-400/80">
              Нет локальных изменений (working tree clean).
            </div>
          ) : (
            <div className="space-y-4">
              {diff.status_short && (
                <div className="rounded-lg bg-[#111114] p-3 ring-1 ring-white/[0.06]">
                  <div className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                    git status -s
                  </div>
                  <pre className="whitespace-pre-wrap text-xs text-amber-300">
                    {diff.status_short}
                  </pre>
                </div>
              )}

              {diff.diff_text ? (
                <div className="overflow-x-auto rounded-lg bg-[#0D0D10] ring-1 ring-white/[0.06]">
                  {diffLines.map((line, idx) => (
                    <div
                      key={idx}
                      className={`px-3 py-0.5 whitespace-pre ${classifyDiffLine(line)}`}
                    >
                      {line || " "}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg bg-[#111114] p-3 text-xs text-zinc-400 ring-1 ring-white/[0.06]">
                  Изменения касаются только неотслеживаемых (untracked) или уже проиндексированных файлов.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
