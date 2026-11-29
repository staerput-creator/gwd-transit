import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eraser,
  Terminal,
} from "lucide-react";
import type { LogEntry } from "../types";

interface ConsoleLogProps {
  logs: LogEntry[];
  onClear: () => void;
}

const LEVEL_STYLES: Record<string, string> = {
  info: "text-zinc-300",
  success: "text-emerald-400",
  warn: "text-[#D4AF6A]",
  error: "text-red-400",
  cmd: "text-sky-400",
  dim: "text-zinc-500",
};

export const ConsoleLog: React.FC<ConsoleLogProps> = ({ logs, onClear }) => {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (expanded) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs, expanded]);

  const latest = logs.length > 0 ? logs[logs.length - 1] : null;

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const text = logs
      .map((l) => `[${l.timestamp}] [${l.level.toUpperCase()}] ${l.message}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClear();
  };

  return (
    <div
      className={`fixed bottom-0 left-[248px] right-0 z-30 flex flex-col border-t border-white/[0.08] bg-[#121214]/88 backdrop-blur-2xl transition-all duration-300 ease-out ${
        expanded ? "h-[260px] shadow-2xl" : "h-[44px]"
      }`}
    >
      {/* Always-visible 44px Header Strip */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
        className="flex h-[44px] shrink-0 cursor-pointer items-center justify-between gap-3 px-5 select-none hover:bg-white/[0.03]"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Terminal className="h-3.5 w-3.5 shrink-0 text-[#B89047]" />
          <span className="shrink-0 text-[11px] font-medium text-zinc-300">
            Журнал
          </span>
          <span className="shrink-0 rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] tabular-nums text-zinc-400">
            {logs.length}
          </span>

          {latest ? (
            <span
              className={`truncate font-mono text-[11px] ${
                LEVEL_STYLES[latest.level] ?? "text-zinc-400"
              }`}
            >
              <span className="mr-2 text-zinc-600 tabular-nums">
                {latest.timestamp}
              </span>
              {latest.message}
            </span>
          ) : (
            <span className="truncate font-mono text-[11px] text-zinc-500">
              Готов к работе
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {expanded && (
            <>
              <button
                type="button"
                onClick={(e) => void handleCopy(e)}
                disabled={logs.length === 0}
                className="inline-flex h-6 items-center gap-1 rounded-lg bg-white/[0.05] px-2 text-[11px] text-zinc-300 transition hover:bg-white/[0.1] disabled:opacity-35"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span className="text-emerald-400">Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Копировать</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleClear}
                disabled={logs.length === 0}
                className="inline-flex h-6 items-center gap-1 rounded-lg bg-white/[0.05] px-2 text-[11px] text-zinc-300 transition hover:bg-white/[0.1] disabled:opacity-35"
              >
                <Eraser className="h-3 w-3" />
                <span>Очистить</span>
              </button>
            </>
          )}

          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-zinc-400">
            {expanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </span>
        </div>
      </div>

      {/* Expandable Log Viewport */}
      {expanded && (
        <div className="min-h-0 flex-1 overflow-y-auto border-t border-white/[0.06] px-5 py-2.5 font-mono text-[12px] leading-relaxed">
          {logs.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-zinc-600">
              Журнал пуст.
            </div>
          ) : (
            <div className="space-y-0.5">
              {logs.map((entry) => {
                const colorClass = LEVEL_STYLES[entry.level] ?? "text-zinc-300";
                return (
                  <div
                    key={entry.id}
                    className="flex items-start gap-3 rounded px-1.5 py-0.5 whitespace-pre-wrap break-words hover:bg-white/[0.03]"
                  >
                    <span className="shrink-0 select-none text-[11px] tabular-nums text-zinc-600">
                      {entry.timestamp}
                    </span>
                    <span className={colorClass}>{entry.message}</span>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
