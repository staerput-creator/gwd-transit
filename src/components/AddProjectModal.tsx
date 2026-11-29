import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { api } from "../lib/tauri";
import type {
  DeployStep,
  DetectedProjectInfo,
  PrepareWorkspaceOptions,
  ProjectConfig,
} from "../types";

interface AddProjectModalProps {
  open: boolean;
  initialDir?: string | null;
  onClose: () => void;
  onSave: (
    project: ProjectConfig,
    prepareOptions: PrepareWorkspaceOptions
  ) => Promise<void>;
}

const DEFAULT_EXTENSIONS =
  ".py, .ts, .tsx, .js, .jsx, .css, .html, .json, .toml, .yml, .yaml, .md";
const DEFAULT_EXCLUDE_DIRS =
  ".git, .venv, venv, node_modules, __pycache__, dist, build, target, gen, .next, .nuxt";
const DEFAULT_EXCLUDE_FILES =
  "package-lock.json, yarn.lock, pnpm-lock.yaml, Cargo.lock, PROJECT_SNAPSHOT.txt, PROJECT_MAP.md";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export const AddProjectModal: React.FC<AddProjectModalProps> = ({
  open,
  initialDir,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState("");
  const [id, setId] = useState("");
  const [idTouched, setIdTouched] = useState(false);
  const [projectDir, setProjectDir] = useState("");
  const [remoteBase, setRemoteBase] = useState("gdrive:");
  const [filterFile, setFilterFile] = useState(".buffer_filter");
  const [strictSourceOnly, setStrictSourceOnly] = useState(true);
  const [extensions, setExtensions] = useState(DEFAULT_EXTENSIONS);
  const [excludeDirs, setExcludeDirs] = useState(DEFAULT_EXCLUDE_DIRS);
  const [excludeFiles, setExcludeFiles] = useState(DEFAULT_EXCLUDE_FILES);
  const [pyCheckDir, setPyCheckDir] = useState("");
  const [pyVenvBin, setPyVenvBin] = useState("");
  const [deploySteps, setDeploySteps] = useState<
    Array<{ label: string; cmdStr: string; cwd: string }>
  >([]);

  const [detected, setDetected] = useState<DetectedProjectInfo | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [createFilter, setCreateFilter] = useState(true);
  const [createAgentsMd, setCreateAgentsMd] = useState(true);
  const [initGit, setInitGit] = useState(true);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const resetForm = useCallback(() => {
    setName("");
    setId("");
    setIdTouched(false);
    setProjectDir("");
    setRemoteBase("gdrive:");
    setFilterFile(".buffer_filter");
    setStrictSourceOnly(true);
    setExtensions(DEFAULT_EXTENSIONS);
    setExcludeDirs(DEFAULT_EXCLUDE_DIRS);
    setExcludeFiles(DEFAULT_EXCLUDE_FILES);
    setPyCheckDir("");
    setPyVenvBin("");
    setDeploySteps([]);
    setDetected(null);
    setCreateFilter(true);
    setCreateAgentsMd(true);
    setInitGit(true);
    setAdvancedOpen(false);
    setError(null);
  }, []);

  const runAutoDetect = useCallback(async (dirPath: string) => {
    setDetecting(true);
    setError(null);
    try {
      const info = await api.detectProjectProfile(dirPath);
      setDetected(info);
      setName(info.profile.name);
      setId(info.profile.id);
      setIdTouched(true);
      setProjectDir(info.profile.project_dir);
      setRemoteBase(info.profile.remote_base);
      setFilterFile(info.profile.filter_file || ".buffer_filter");
      setStrictSourceOnly(info.profile.strict_source_only ?? true);
      setExtensions(info.profile.snapshot_extensions.join(", "));
      setExcludeDirs(info.profile.snapshot_exclude_dirs.join(", "));
      setExcludeFiles(info.profile.snapshot_exclude_files.join(", "));
      setPyCheckDir(info.profile.py_check_dir || "");
      setPyVenvBin(info.profile.py_venv_bin || "");
      setDeploySteps(
        info.profile.deploy_steps.map((s) => ({
          label: s.label,
          cmdStr: s.cmd.join(" "),
          cwd: s.cwd || ".",
        }))
      );

      setCreateFilter(!info.has_buffer_filter);
      setCreateAgentsMd(!info.has_agents_md);
      setInitGit(!info.has_git);
    } catch (e) {
      setError(`Автоопределение не удалось: ${String(e)}`);
    } finally {
      setDetecting(false);
    }
  }, []);

  useEffect(() => {
    if (open && initialDir) {
      setProjectDir(initialDir);
      void runAutoDetect(initialDir);
    } else if (!open) {
      resetForm();
    }
  }, [open, initialDir, runAutoDetect, resetForm]);

  if (!open) return null;

  const handlePickFolder = async () => {
    try {
      const picked = await api.pickDirectory("Выберите папку проекта");
      if (picked) {
        setProjectDir(picked);
        await runAutoDetect(picked);
      }
    } catch (e) {
      setError(`Не удалось открыть диалог выбора папки: ${String(e)}`);
    }
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!idTouched) {
      const generated = slugify(val);
      setId(generated);
      if (generated) {
        setRemoteBase(`gdrive:${generated}-buffer`);
      }
    }
  };

  const addDeployRow = () => {
    setDeploySteps((prev) => [
      ...prev,
      { label: "Сборка проекта", cmdStr: "npm run build", cwd: "." },
    ]);
  };

  const removeDeployRow = (idx: number) => {
    setDeploySteps((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateDeployRow = (
    idx: number,
    field: "label" | "cmdStr" | "cwd",
    value: string
  ) => {
    setDeploySteps((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const parseList = (raw: string): string[] =>
    raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const finalId = (id || slugify(name)).trim();
    if (!finalId || !name.trim() || !projectDir.trim() || !remoteBase.trim()) {
      setError(
        "Выберите папку проекта или заполните обязательные поля (Название, ID, Папка, Remote)."
      );
      return;
    }

    const parsedSteps: DeployStep[] = deploySteps
      .map((s) => ({
        label: s.label.trim() || s.cmdStr.trim(),
        cmd: s.cmdStr
          .trim()
          .split(/\s+/)
          .filter(Boolean),
        cwd: s.cwd.trim() || ".",
      }))
      .filter((s) => s.cmd.length > 0);

    const payload: ProjectConfig = {
      id: finalId,
      name: name.trim(),
      project_dir: projectDir.trim(),
      remote_base: remoteBase.trim(),
      filter_file: filterFile.trim() || ".buffer_filter",
      strict_source_only: strictSourceOnly,
      snapshot_extensions: parseList(extensions),
      snapshot_exclude_dirs: parseList(excludeDirs),
      snapshot_exclude_files: parseList(excludeFiles),
      py_check_dir: pyCheckDir.trim(),
      py_venv_bin: pyVenvBin.trim(),
      deploy_steps: parsedSteps,
    };

    const prepareOptions: PrepareWorkspaceOptions = {
      create_filter: createFilter,
      create_agents_md: createAgentsMd,
      init_git: initGit,
      strict_source_only: strictSourceOnly,
      stack_label: detected?.stack_label ?? "Universal",
    };

    try {
      setSaving(true);
      await onSave(payload, prepareOptions);
      resetForm();
      onClose();
    } catch (err) {
      setError(String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="dark-glass-strong flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div>
            <h3 className="font-serif text-xl font-semibold text-zinc-50">
              Подключить проект
            </h3>
            <p className="text-[11px] text-zinc-400">
              Авто-определение стека, строгого фильтра исходников и команд сборки
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-white/[0.08] hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 overflow-y-auto p-6 space-y-4"
        >
          {error && (
            <div className="rounded-xl bg-red-950/50 px-3 py-2 text-xs text-red-300 ring-1 ring-red-500/30">
              {error}
            </div>
          )}

          {/* Primary Folder Picker */}
          <div className="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/[0.08]">
            <button
              type="button"
              onClick={handlePickFolder}
              disabled={detecting}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0A3222] px-4 text-xs font-semibold text-emerald-50 ring-1 ring-emerald-400/25 shadow-lg shadow-[#0A3222]/40 transition hover:bg-[#0E442E] disabled:opacity-50"
            >
              <FolderOpen className="h-4 w-4 text-[#B89047]" />
              <span>
                {detecting
                  ? "Анализ структуры проекта..."
                  : projectDir
                    ? "Выбрать другую папку проекта..."
                    : "Выбрать папку проекта..."}
              </span>
            </button>

            {projectDir && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="truncate font-mono text-[11px] text-zinc-400">
                  {projectDir}
                </span>
                {detected && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0A3222]/80 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-400/25">
                    <Sparkles className="h-3 w-3 text-[#B89047]" />
                    Стек: {detected.stack_label}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Core Identity Fields */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">
                Название проекта *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="my-project · Python"
                className="h-9 w-full rounded-xl bg-[#0D0D0D] px-3 text-xs text-zinc-100 placeholder-zinc-600 ring-1 ring-white/[0.08] focus:outline-none focus:ring-[#B89047]/60"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">
                ID профиля (slug) *
              </label>
              <input
                type="text"
                value={id}
                onChange={(e) => {
                  setIdTouched(true);
                  setId(e.target.value);
                }}
                placeholder="my-project"
                className="h-9 w-full rounded-xl bg-[#0D0D0D] px-3 font-mono text-xs text-zinc-100 placeholder-zinc-600 ring-1 ring-white/[0.08] focus:outline-none focus:ring-[#B89047]/60"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">
              Папка на Google Диске (rclone remote_base) *
            </label>
            <input
              type="text"
              value={remoteBase}
              onChange={(e) => setRemoteBase(e.target.value)}
              placeholder="gdrive:my-project-buffer"
              className="h-9 w-full rounded-xl bg-[#0D0D0D] px-3 font-mono text-xs text-zinc-100 placeholder-zinc-600 ring-1 ring-white/[0.08] focus:outline-none focus:ring-[#B89047]/60"
            />
          </div>

          {/* Filter Mode Switcher (Strict Source Whitelist vs Non-System) */}
          <div className="rounded-2xl bg-white/[0.03] p-3.5 ring-1 ring-white/[0.08]">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-widest text-[#B89047]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Режим фильтрации .buffer_filter</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setStrictSourceOnly(true)}
                className={`rounded-xl px-3 py-2 text-left text-xs transition ${
                  strictSourceOnly
                    ? "bg-[#0A3222]/85 text-emerald-50 ring-1 ring-emerald-400/30"
                    : "bg-white/[0.03] text-zinc-400 ring-1 ring-white/[0.06] hover:text-zinc-200"
                }`}
              >
                <div className="font-medium">Только исходный код</div>
                <div className="mt-0.5 text-[10px] opacity-75">
                  Строгий whitelist (.py, .ts, .rs, конфиги)
                </div>
              </button>

              <button
                type="button"
                onClick={() => setStrictSourceOnly(false)}
                className={`rounded-xl px-3 py-2 text-left text-xs transition ${
                  !strictSourceOnly
                    ? "bg-[#0A3222]/85 text-emerald-50 ring-1 ring-emerald-400/30"
                    : "bg-white/[0.03] text-zinc-400 ring-1 ring-white/[0.06] hover:text-zinc-200"
                }`}
              >
                <div className="font-medium">Все кроме системных</div>
                <div className="mt-0.5 text-[10px] opacity-75">
                  Исключает node_modules, .venv, target, .env*
                </div>
              </button>
            </div>
          </div>

          {/* 3 Auto-Initialization Checkboxes */}
          <div className="rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/[0.08] space-y-2.5">
            <div className="text-[10px] font-medium uppercase tracking-widest text-zinc-500">
              Авто-подготовка рабочего пространства
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-zinc-200">
              <input
                type="checkbox"
                checked={createFilter}
                onChange={(e) => setCreateFilter(e.target.checked)}
                disabled={detected?.has_buffer_filter}
                className="mt-0.5 h-3.5 w-3.5 rounded bg-[#0D0D0D] accent-emerald-500"
              />
              <span className="flex-1">
                Создать <code className="font-mono text-zinc-100">.buffer_filter</code>{" "}
                <span className="text-zinc-500">
                  (блокирует кэши языков, зависимости и секреты)
                </span>
                {detected?.has_buffer_filter && (
                  <span className="ml-2 inline-flex items-center gap-1 text-[11px] text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" /> уже есть
                  </span>
                )}
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-zinc-200">
              <input
                type="checkbox"
                checked={createAgentsMd}
                onChange={(e) => setCreateAgentsMd(e.target.checked)}
                disabled={detected?.has_agents_md}
                className="mt-0.5 h-3.5 w-3.5 rounded bg-[#0D0D0D] accent-emerald-500"
              />
              <span className="flex-1">
                Создать <code className="font-mono text-zinc-100">AGENTS.md</code>{" "}
                <span className="text-zinc-500">(инструкция для ИИ-агента)</span>
                {detected?.has_agents_md && (
                  <span className="ml-2 inline-flex items-center gap-1 text-[11px] text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" /> уже есть
                  </span>
                )}
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-zinc-200">
              <input
                type="checkbox"
                checked={initGit}
                onChange={(e) => setInitGit(e.target.checked)}
                disabled={detected?.has_git}
                className="mt-0.5 h-3.5 w-3.5 rounded bg-[#0D0D0D] accent-emerald-500"
              />
              <span className="flex-1">
                Инициализировать Git, если репозиторий ещё не создан
                {detected?.has_git && (
                  <span className="ml-2 inline-flex items-center gap-1 text-[11px] text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" /> уже есть
                  </span>
                )}
              </span>
            </label>
          </div>

          {/* Collapsible Advanced Settings Accordion */}
          <div className="rounded-2xl bg-white/[0.02] ring-1 ring-white/[0.06]">
            <button
              type="button"
              onClick={() => setAdvancedOpen((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium text-zinc-400 transition hover:text-zinc-200"
            >
              <span>Расширенные настройки (необязательно)</span>
              {advancedOpen ? (
                <ChevronDown className="h-4 w-4 text-zinc-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-zinc-500" />
              )}
            </button>

            {advancedOpen && (
              <div className="space-y-3 border-t border-white/[0.06] p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-500">
                      Путь проекта (вручную)
                    </label>
                    <input
                      type="text"
                      value={projectDir}
                      onChange={(e) => setProjectDir(e.target.value)}
                      placeholder="~/my-project"
                      className="h-8 w-full rounded-lg bg-[#0D0D0D] px-2.5 font-mono text-xs text-zinc-100 ring-1 ring-white/[0.08] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-500">
                      Файл фильтра rclone
                    </label>
                    <input
                      type="text"
                      value={filterFile}
                      onChange={(e) => setFilterFile(e.target.value)}
                      className="h-8 w-full rounded-lg bg-[#0D0D0D] px-2.5 font-mono text-xs text-zinc-100 ring-1 ring-white/[0.08] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-zinc-500">
                    Расширения файлов для снапшота
                  </label>
                  <input
                    type="text"
                    value={extensions}
                    onChange={(e) => setExtensions(e.target.value)}
                    className="h-8 w-full rounded-lg bg-[#0D0D0D] px-2.5 font-mono text-xs text-zinc-100 ring-1 ring-white/[0.08] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-500">
                      Исключённые папки
                    </label>
                    <input
                      type="text"
                      value={excludeDirs}
                      onChange={(e) => setExcludeDirs(e.target.value)}
                      className="h-8 w-full rounded-lg bg-[#0D0D0D] px-2.5 font-mono text-xs text-zinc-100 ring-1 ring-white/[0.08] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-500">
                      Исключённые файлы
                    </label>
                    <input
                      type="text"
                      value={excludeFiles}
                      onChange={(e) => setExcludeFiles(e.target.value)}
                      className="h-8 w-full rounded-lg bg-[#0D0D0D] px-2.5 font-mono text-xs text-zinc-100 ring-1 ring-white/[0.08] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-500">
                      Папка проверки Python (py_check_dir)
                    </label>
                    <input
                      type="text"
                      value={pyCheckDir}
                      onChange={(e) => setPyCheckDir(e.target.value)}
                      placeholder="server/app"
                      className="h-8 w-full rounded-lg bg-[#0D0D0D] px-2.5 font-mono text-xs text-zinc-100 ring-1 ring-white/[0.08] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-500">
                      Python venv (py_venv_bin)
                    </label>
                    <input
                      type="text"
                      value={pyVenvBin}
                      onChange={(e) => setPyVenvBin(e.target.value)}
                      placeholder="server/.venv/bin/python3"
                      className="h-8 w-full rounded-lg bg-[#0D0D0D] px-2.5 font-mono text-xs text-zinc-100 ring-1 ring-white/[0.08] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-[#0D0D0D]/80 p-3 ring-1 ring-white/[0.06]">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-medium text-zinc-400">
                      Шаги сборки и деплоя (deploy_steps)
                    </span>
                    <button
                      type="button"
                      onClick={addDeployRow}
                      className="inline-flex h-6 items-center gap-1 rounded-lg bg-white/[0.06] px-2 text-[11px] text-zinc-200 hover:bg-white/[0.1]"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Шаг</span>
                    </button>
                  </div>

                  {deploySteps.length === 0 ? (
                    <p className="text-[11px] text-zinc-600">
                      Шаги деплоя не заданы.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {deploySteps.map((row, idx) => (
                        <div
                          key={idx}
                          className="grid grid-cols-12 items-center gap-1.5"
                        >
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) =>
                              updateDeployRow(idx, "label", e.target.value)
                            }
                            placeholder="Описание"
                            className="col-span-4 h-7 rounded-lg bg-[#1C1C1E] px-2 text-[11px] text-zinc-100 ring-1 ring-white/[0.06] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={row.cmdStr}
                            onChange={(e) =>
                              updateDeployRow(idx, "cmdStr", e.target.value)
                            }
                            placeholder="npm run build"
                            className="col-span-5 h-7 rounded-lg bg-[#1C1C1E] px-2 font-mono text-[11px] text-zinc-100 ring-1 ring-white/[0.06] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={row.cwd}
                            onChange={(e) =>
                              updateDeployRow(idx, "cwd", e.target.value)
                            }
                            placeholder="."
                            className="col-span-2 h-7 rounded-lg bg-[#1C1C1E] px-2 font-mono text-[11px] text-zinc-100 ring-1 ring-white/[0.06] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => removeDeployRow(idx)}
                            className="col-span-1 flex h-7 items-center justify-center rounded-lg bg-white/[0.05] text-zinc-500 hover:text-red-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-xl bg-white/[0.05] px-4 text-xs font-medium text-zinc-300 ring-1 ring-white/[0.08] transition hover:bg-white/[0.1]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={saving || detecting}
              className="h-9 rounded-xl bg-[#0A3222] px-5 text-xs font-semibold text-emerald-50 ring-1 ring-emerald-400/25 shadow-lg shadow-[#0A3222]/40 transition hover:bg-[#0E442E] disabled:opacity-50"
            >
              {saving ? "Подключение..." : "Подключить проект"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
