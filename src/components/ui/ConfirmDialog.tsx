"use client";

import type { ReactNode } from "react";
import { Loader2, Trash2, TriangleAlert } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  /** Body copy — a string or custom nodes. */
  body?: ReactNode;
  confirmLabel?: string;
  /** Shown while the action runs; also disables both buttons. */
  busy?: boolean;
  /** Non-blocking error surfaced above the buttons (e.g. partial failure). */
  error?: string | null;
  tone?: "danger" | "default";
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Small centred confirmation modal for destructive actions. Styled to match the
 * admin management sketches (light surface, atlas/body fonts).
 */
export default function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = "Confirm",
  busy = false,
  error = null,
  tone = "danger",
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  if (!open) return null;

  const danger = tone === "danger";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/30"
        onClick={() => !busy && onCancel()}
      />
      <div className="relative w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
              danger ? "bg-red-50 text-red-600" : "bg-zinc-100 text-zinc-600"
            }`}
          >
            <TriangleAlert size={18} />
          </div>
          <div className="min-w-0">
            <h4 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
              {title}
            </h4>
            {body ? (
              <div className="mt-1 body-font text-xs leading-relaxed text-zinc-500">
                {body}
              </div>
            ) : null}
          </div>
        </div>

        {error ? (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 body-font text-xs text-red-600">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 body-font text-xs font-semibold text-white disabled:opacity-60 ${
              danger
                ? "bg-red-600 hover:bg-red-700"
                : "bg-[#1A1020] hover:opacity-90"
            }`}
          >
            {busy ? (
              <>
                <Loader2 size={12} className="animate-spin" /> Working…
              </>
            ) : (
              <>
                {danger ? <Trash2 size={12} /> : null}
                {confirmLabel}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
