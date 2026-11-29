import React, { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Copy, Minus, Square, X } from "lucide-react";

export const Titlebar: React.FC = () => {
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    const win = getCurrentWindow();
    let unlisten: (() => void) | undefined;

    (async () => {
      try {
        setMaximized(await win.isMaximized());
        unlisten = await win.onResized(async () => {
          setMaximized(await win.isMaximized());
        });
      } catch {
        // Ignore if running in plain browser preview
      }
    })();

    return () => {
      unlisten?.();
    };
  }, []);

  const handleMinimize = async () => {
    try {
      await getCurrentWindow().minimize();
    } catch {
      // ignore
    }
  };

  const handleToggleMaximize = async () => {
    try {
      const win = getCurrentWindow();
      await win.toggleMaximize();
      setMaximized(await win.isMaximized());
    } catch {
      // ignore
    }
  };

  const handleClose = async () => {
    try {
      await getCurrentWindow().close();
    } catch {
      // ignore
    }
  };

  return (
    <header className="relative z-40 flex h-9 w-full shrink-0 select-none items-center justify-between border-b border-white/[0.06] bg-[#09090B]/95 backdrop-blur-xl">
      {/* Draggable Window Title Region */}
      <div
        data-tauri-drag-region
        onDoubleClick={() => void handleToggleMaximize()}
        className="flex h-full min-w-0 flex-1 items-center gap-2.5 pl-4"
      >
        <span className="pointer-events-none inline-flex h-4 w-4 items-center justify-center rounded bg-[#0A3222] text-[8px] font-bold tracking-tighter text-[#B89047] ring-1 ring-[#B89047]/40">
          G
        </span>
        <span className="pointer-events-none font-serif text-sm font-semibold tracking-wide text-zinc-200">
          GWD Transit
        </span>
        <span className="pointer-events-none rounded-md bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-[#B89047]/90 ring-1 ring-white/[0.06]">
          v2.0
        </span>
      </div>

      {/* Window Caption Controls */}
      <div className="flex h-full items-center">
        <button
          type="button"
          onClick={() => void handleMinimize()}
          title="Свернуть"
          className="inline-flex h-full w-11 items-center justify-center text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-100"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => void handleToggleMaximize()}
          title={maximized ? "Восстановить" : "Развернуть"}
          className="inline-flex h-full w-11 items-center justify-center text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-100"
        >
          {maximized ? (
            <Copy className="h-3 w-3" />
          ) : (
            <Square className="h-3 w-3" />
          )}
        </button>
        <button
          type="button"
          onClick={() => void handleClose()}
          title="Закрыть"
          className="inline-flex h-full w-11 items-center justify-center text-zinc-400 transition hover:bg-red-500/25 hover:text-red-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
};