import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Download,
  Folder,
  FolderPlus,
  HardDrive,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import { api } from "../lib/tauri";
import type { DriveFolder, DriveStatus } from "../types";

interface DriveExplorerModalProps {
  open: boolean;
  driveStatus: DriveStatus | null;
  activeProjectName?: string;
  onRefreshDriveStatus: () => Promise<DriveStatus | null>;
  onSelectFolder?: (remoteBase: string) => Promise<void>;
  onClose: () => void;
}

export const DriveExplorerModal: React.FC<DriveExplorerModalProps> = ({
  open,
  driveStatus,
  activeProjectName,
  onRefreshDriveStatus,
  onSelectFolder,
  onClose,
}) => {
  const [remoteName, setRemoteName] = useState("gdrive");
  const [currentPath, setCurrentPath] = useState("");
  const [folders, setFolders] = useState<DriveFolder[]>([]);
  const [loading, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [creating, setCreating] = useState(false);
  const [binding, setBinding] = useState(false);
  const [rcloneReady, setRcloneReady] = useState<boolean | null>(null);
  const [installingRclone, setInstallingRclone] = useState(false);
  const [rcloneVersionInfo, setRcloneVersionInfo] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const [showNewInput, setShowNewInput] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveRemote = driveStatus?.remote_name || remoteName || "gdrive";

  const loadFolders = useCallback(
    async (remote: string, path: string) => {
      setLoading(true);
      setError(null);
      try {
        const list = await api.listGdriveDirs(remote, path);
        setFolders(list);
      } catch (e) {
        setError(String(e));
        setFolders([]);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!open) return;
    setError(null);
    setShowNewInput(false);
    setNewFolderName("");
    if (driveStatus?.connected) {
      setRcloneReady(true);
      setRemoteName(driveStatus.remote_name || "gdrive");
      void loadFolders(driveStatus.remote_name || "gdrive", currentPath);
    } else {
      void api
        .checkRcloneInstalled()
        .then((installed) => setRcloneReady(installed))
        .catch(() => setRcloneReady(false));
    }
  }, [open, driveStatus?.connected, driveStatus?.remote_name, currentPath, loadFolders]);

  if (!open) return null;

  const breadcrumbs = currentPath
    ? currentPath.split("/").filter(Boolean)
    : [];

  const currentRemoteBase = currentPath
    ? `${effectiveRemote}:${currentPath}`
    : `${effectiveRemote}:`;

  const handleInstallRclone = async () => {
    setInstallingRclone(true);
    setError(null);
    try {
      const ver = await api.installRclone();
      setRcloneVersionInfo(ver);
      setRcloneReady(true);
      await onRefreshDriveStatus();
    } catch (e) {
      setError(String(e));
    } finally {
      setInstallingRclone(false);
    }
  };

  const handleConnectOAuth = async () => {
    setConnecting(true);
    setError(null);
    try {
      await api.connectGdriveOauth(remoteName.trim() || "gdrive");
      const fresh = await onRefreshDriveStatus();
      if (fresh?.connected) {
        setCurrentPath("");
        await loadFolders(fresh.remote_name, "");
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setConnecting(false);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      await api.createGdriveDir(
        effectiveRemote,
        currentPath,
        newFolderName.trim()
      );
      setNewFolderName("");
      setShowNewInput(false);
      await loadFolders(effectiveRemote, currentPath);
    } catch (err) {
      setError(String(err));
    } finally {
      setCreating(false);
    }
  };

  const handleBindCurrent = async () => {
    if (!onSelectFolder) return;
    if (!currentPath) {
      setError(
        "Выберите конкретную подпапку (или создайте новую) — не рекомендуется привязывать корень Google Диска."
      );
      return;
    }
    setBinding(true);
    setError(null);
    try {
      await onSelectFolder(currentRemoteBase);
      onClose();
    } catch (err) {
      setError(String(err));
    } finally {
      setBinding(false);
    }
  };

  const rcloneMissing = rcloneReady === false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="dark-glass-strong flex h-[78vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0A3222] ring-1 ring-[#B89047]/40">
              <Cloud className="h-4 w-4 text-[#B89047]" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-semibold text-zinc-50">
                Google Диск Explorer
              </h3>
              <p className="text-[11px] text-zinc-400">
                {driveStatus?.connected
                  ? `Подключён ${effectiveRemote}: · Занято ${driveStatus.used_space} из ${driveStatus.total_space}`
                  : "Подключите аккаунт Google через встроенное окно авторизации"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-white/[0.08] hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        {!driveStatus?.connected ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0A3222]/80 ring-1 ring-[#B89047]/40">
              <HardDrive className="h-6 w-6 text-[#B89047]" />
            </div>

            {rcloneMissing ? (
              <>
                <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#B89047]/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-[#D4AF6A] ring-1 ring-[#B89047]/30">
                  Первичная настройка
                </span>
                <h4 className="font-serif text-2xl font-semibold text-zinc-100">
                  Установите движок rclone
                </h4>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-zinc-400">
                  Для синхронизации с Google Диском требуется утилита{" "}
                  <code className="font-mono text-zinc-300">rclone</code>. GWD Transit
                  может скачать официальный релиз и установить его в локальную папку
                  приложения автоматически.
                </p>

                {error && (
                  <div className="mt-4 w-full max-w-md rounded-xl bg-red-950/50 px-3.5 py-2.5 text-xs text-red-300 ring-1 ring-red-500/30">
                    {error}
                  </div>
                )}

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => void handleInstallRclone()}
                    disabled={installingRclone}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0A3222] px-5 text-xs font-semibold text-emerald-50 ring-1 ring-emerald-400/25 shadow-lg shadow-[#0A3222]/40 transition hover:bg-[#0E442E] disabled:opacity-50"
                  >
                    {installingRclone ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-[#B89047]" />
                        <span>Скачивание и установка rclone...</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4 text-[#B89047]" />
                        <span>Установить rclone автоматически</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h4 className="font-serif text-2xl font-semibold text-zinc-100">
                  Подключение Google Диска
                </h4>
                <p className="mt-2 max-w-sm text-xs leading-relaxed text-zinc-400">
                  GWD Transit запустит{" "}
                  <code className="font-mono text-zinc-300">rclone</code> и откроет
                  страницу входа Google прямо во встроенном окне приложения. После
                  подтверждения окно закроется автоматически.
                </p>

                {rcloneVersionInfo && (
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#0A3222]/60 px-3 py-1.5 text-[11px] text-emerald-200 ring-1 ring-emerald-400/25">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#B89047]" />
                    <span>Установлен {rcloneVersionInfo}</span>
                  </div>
                )}

                {error && (
                  <div className="mt-4 w-full max-w-sm rounded-xl bg-red-950/50 px-3 py-2 text-xs text-red-300 ring-1 ring-red-500/30">
                    {error}
                  </div>
                )}

                <div className="mt-5 flex items-center gap-2">
                  <input
                    type="text"
                    value={remoteName}
                    onChange={(e) => setRemoteName(e.target.value)}
                    placeholder="gdrive"
                    className="h-10 w-36 rounded-xl bg-[#0D0D0D] px-3 font-mono text-xs text-zinc-100 ring-1 ring-white/[0.1] focus:outline-none focus:ring-[#B89047]/60"
                  />
                  <button
                    type="button"
                    onClick={() => void handleConnectOAuth()}
                    disabled={connecting || rcloneReady === null}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0A3222] px-5 text-xs font-semibold text-emerald-50 ring-1 ring-emerald-400/25 shadow-lg shadow-[#0A3222]/40 transition hover:bg-[#0E442E] disabled:opacity-50"
                  >
                    {connecting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-[#B89047]" />
                        <span>Ожидание входа Google...</span>
                      </>
                    ) : (
                      <>
                        <Cloud className="h-4 w-4 text-[#B89047]" />
                        <span>Войти в Google Диск</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <>
            {/* Breadcrumbs + Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.02] px-6 py-2.5">
              <div className="flex flex-wrap items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setCurrentPath("")}
                  className={`rounded-lg px-2 py-1 font-medium transition ${
                    currentPath === ""
                      ? "bg-[#0A3222]/80 text-emerald-100"
                      : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200"
                  }`}
                >
                  Мой диск
                </button>
                {breadcrumbs.map((crumb, idx) => {
                  const target = breadcrumbs.slice(0, idx + 1).join("/");
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <React.Fragment key={target}>
                      <ChevronRight className="h-3.5 w-3.5 text-zinc-600" />
                      <button
                        type="button"
                        onClick={() => setCurrentPath(target)}
                        className={`rounded-lg px-2 py-1 font-medium transition ${
                          isLast
                            ? "bg-[#0A3222]/80 text-emerald-100"
                            : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200"
                        }`}
                      >
                        {crumb}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowNewInput((v) => !v)}
                  className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-white/[0.05] px-2.5 text-[11px] font-medium text-zinc-200 ring-1 ring-white/[0.08] transition hover:bg-white/[0.09]"
                >
                  <FolderPlus className="h-3.5 w-3.5 text-[#B89047]" />
                  <span>Новая папка</span>
                </button>
                <button
                  type="button"
                  onClick={() => void loadFolders(effectiveRemote, currentPath)}
                  disabled={loading}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-100 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                  />
                </button>
              </div>
            </div>

            {/* Inline Create Folder Bar */}
            {showNewInput && (
              <form
                onSubmit={(e) => void handleCreateFolder(e)}
                className="flex items-center gap-2 border-b border-white/[0.08] bg-[#0A3222]/20 px-6 py-2.5"
              >
                <input
                  type="text"
                  autoFocus
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="my-project-buffer"
                  className="h-8 flex-1 rounded-lg bg-[#0D0D0D] px-3 font-mono text-xs text-zinc-100 placeholder-zinc-600 ring-1 ring-white/[0.1] focus:outline-none focus:ring-[#B89047]/60"
                />
                <button
                  type="submit"
                  disabled={creating || !newFolderName.trim()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0A3222] px-3 text-xs font-medium text-emerald-50 ring-1 ring-emerald-400/25 hover:bg-[#0E442E] disabled:opacity-50"
                >
                  {creating ? "Создание..." : "Создать"}
                </button>
              </form>
            )}

            {error && (
              <div className="mx-6 mt-3 rounded-xl bg-red-950/50 px-3 py-2 text-xs text-red-300 ring-1 ring-red-500/30">
                {error}
              </div>
            )}

            {/* Folder List */}
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {loading ? (
                <div className="flex h-full items-center justify-center gap-2 text-xs text-zinc-500">
                  <Loader2 className="h-4 w-4 animate-spin text-[#B89047]" />
                  <span>Загрузка папок Google Диска...</span>
                </div>
              ) : folders.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-xs text-zinc-500">
                  <Folder className="mb-2 h-8 w-8 text-zinc-700" />
                  <span>В этой директории нет подпапок</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {folders.map((folder) => (
                    <button
                      key={folder.path}
                      type="button"
                      onClick={() => setCurrentPath(folder.path)}
                      className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-3.5 py-2.5 text-left ring-1 ring-white/[0.06] transition hover:bg-[#0A3222]/40 hover:ring-emerald-400/25"
                    >
                      <Folder className="h-4 w-4 shrink-0 text-[#B89047]" />
                      <span className="truncate text-xs font-medium text-zinc-200">
                        {folder.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer with Bind Action */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-white/[0.02] px-6 py-3.5">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Текущий путь
                </div>
                <div className="truncate font-mono text-xs text-[#B89047]">
                  {currentRemoteBase}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 rounded-xl bg-white/[0.05] px-4 text-xs font-medium text-zinc-300 ring-1 ring-white/[0.08] hover:bg-white/[0.1]"
                >
                  Закрыть
                </button>
                {onSelectFolder && (
                  <button
                    type="button"
                    onClick={() => void handleBindCurrent()}
                    disabled={binding || !currentPath}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0A3222] px-4 text-xs font-semibold text-emerald-50 ring-1 ring-emerald-400/25 shadow-lg shadow-[#0A3222]/40 transition hover:bg-[#0E442E] disabled:opacity-40"
                  >
                    <Check className="h-3.5 w-3.5 text-[#B89047]" />
                    <span>
                      {binding
                        ? "Привязка..."
                        : activeProjectName
                          ? "Выбрать эту папку для проекта"
                          : "Выбрать эту папку"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};