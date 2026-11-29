import React, { useState } from "react";
import { GitCommitHorizontal, X } from "lucide-react";

interface CommitModalProps {
  open: boolean;
  projectName: string;
  onClose: () => void;
  onConfirm: (message: string) => Promise<void>;
}

export const CommitModal: React.FC<CommitModalProps> = ({
  open,
  projectName,
  onClose,
  onConfirm,
}) => {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      setSubmitting(true);
      await onConfirm(message.trim());
      setMessage("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl bg-[#111114] ring-1 ring-white/[0.08] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <GitCommitHorizontal className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-zinc-100">
              Сохранить в Git
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-zinc-400">
            Будут выполнены <code className="font-mono text-zinc-200">git add -A</code> и{" "}
            <code className="font-mono text-zinc-200">git commit</code> в проекте{" "}
            <span className="font-medium text-zinc-200">{projectName}</span>.
          </p>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Сообщение коммита
            </label>
            <input
              type="text"
              autoFocus
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="feat: apply incoming updates"
              className="h-9 w-full rounded-lg bg-[#09090B] px-3 text-xs text-zinc-100 placeholder-zinc-600 ring-1 ring-white/[0.08] focus:outline-none focus:ring-zinc-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-8 rounded-lg bg-[#18181C] px-3.5 text-xs font-medium text-zinc-300 ring-1 ring-white/[0.06] hover:bg-[#202026]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={!message.trim() || submitting}
              className="h-8 rounded-lg bg-emerald-500/15 px-4 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/30 transition hover:bg-emerald-500/25 disabled:opacity-40"
            >
              {submitting ? "Выполняется..." : "Выполнить коммит"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
