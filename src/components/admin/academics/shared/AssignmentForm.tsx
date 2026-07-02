"use client";

import { useState } from "react";
import { X, Calendar } from "lucide-react";
import { createAssignment } from "@/lib/assignments";
import type { AssignmentType } from "@/lib/assignments";

interface AssignmentFormProps {
  sectionId: string;
  subjectId: string;
  term?: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const ASSIGNMENT_TYPES: AssignmentType[] = ["HOMEWORK", "CLASSWORK", "QUIZ", "TEST", "PROJECT", "EXAM"];

export default function AssignmentForm({
  sectionId,
  subjectId,
  isOpen,
  onClose,
  onSuccess, term
}: AssignmentFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<AssignmentType>("HOMEWORK");
  const [dueDate, setDueDate] = useState(new Date().toISOString().split("T")[0]);
  const [maxScore, setMaxScore] = useState("100");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("PUBLISHED");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      await createAssignment({
        term,
        title,
        description,
        type,
        dueDate,
        maxScore: Number(maxScore),
        sectionId,
        subjectId,
        status,
      });
      onSuccess?.();
      onClose();
      // Reset form
      setTitle("");
      setDescription("");
      setType("HOMEWORK");
      setDueDate(new Date().toISOString().split("T")[0]);
      setMaxScore("100");
      setStatus("PUBLISHED");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create assignment");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
            Create Assignment
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-zinc-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block body-font text-xs font-semibold text-zinc-700 mb-1">
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Chapter 3 Algebra Exercise"
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm focus:border-zinc-400"
            />
          </div>

          <div>
            <label className="block body-font text-xs font-semibold text-zinc-700 mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Additional instructions or context..."
              rows={3}
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm focus:border-zinc-400"
            />
          </div>

          <div>
            <label className="block body-font text-xs font-semibold text-zinc-700 mb-1">
              Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as AssignmentType)}
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm focus:border-zinc-400"
            >
              {ASSIGNMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.charAt(0) + t.slice(1).toLowerCase().replace("_", " ")}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block body-font text-xs font-semibold text-zinc-700 mb-1">
              Due Date *
            </label>
            <div className="relative">
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm focus:border-zinc-400 pr-10"
              />
              <Calendar size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            </div>
          </div>

          <div>
            <label className="block body-font text-xs font-semibold text-zinc-700 mb-1">
              Max Score
            </label>
            <input
              type="number"
              value={maxScore}
              onChange={(e) => setMaxScore(e.target.value)}
              min="1"
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm focus:border-zinc-400"
            />
          </div>

          <div>
            <label className="block body-font text-xs font-semibold text-zinc-700 mb-1">
              Visibility
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "DRAFT" | "PUBLISHED")}
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm focus:border-zinc-400"
            >
              <option value="PUBLISHED">Publish immediately</option>
              <option value="DRAFT">Save as draft</option>
            </select>
          </div>

          {error && (
            <p className="body-font text-xs text-red-600">{error}</p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-zinc-200 bg-white px-4 py-2 body-font text-sm font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-xl bg-[#427AB5] px-4 py-2 body-font text-sm font-semibold text-white hover:bg-[#346292] disabled:opacity-50"
            >
              {isSubmitting ? "Creating..." : "Create Assignment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}