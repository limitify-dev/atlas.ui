"use client";

import { useMemo } from "react";
import { Check, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Section } from "@/lib/classrooms";

type SectionWithGrade = Section & { gradeName?: string };

/**
 * Multi-select for target classes, grouped by grade.
 * Empty selection means "all students" — the parent decides how to label that.
 */
export default function ClassMultiSelect({
  sections,
  selectedIds,
  onChange,
  disabled = false,
}: {
  sections: SectionWithGrade[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}) {
  const groups = useMemo(() => {
    const byGrade = new Map<string, SectionWithGrade[]>();
    for (const s of sections) {
      const key = s.gradeName || "Other";
      if (!byGrade.has(key)) byGrade.set(key, []);
      byGrade.get(key)!.push(s);
    }
    return [...byGrade.entries()];
  }, [sections]);

  const selected = new Set(selectedIds);

  function toggle(id: string) {
    if (disabled) return;
    onChange(
      selected.has(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id],
    );
  }

  function toggleGrade(gradeSections: SectionWithGrade[]) {
    if (disabled) return;
    const ids = gradeSections.map((s) => s.id);
    const allSelected = ids.every((id) => selected.has(id));
    if (allSelected) {
      onChange(selectedIds.filter((id) => !ids.includes(id)));
    } else {
      onChange([...new Set([...selectedIds, ...ids])]);
    }
  }

  if (sections.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-4 text-center">
        <p className="body-font text-xs text-zinc-400">Loading classes…</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
      {/* Selection summary */}
      <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/60 px-3 py-2">
        <span className="inline-flex items-center gap-1.5 body-font text-[11px] font-semibold text-zinc-600">
          <Users size={11} className="shrink-0" />
          {selectedIds.length === 0
            ? "All students — every class will be targeted"
            : `${selectedIds.length} class${selectedIds.length !== 1 ? "es" : ""} selected`}
        </span>
        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            disabled={disabled}
            className="inline-flex items-center gap-1 body-font text-[11px] font-semibold text-zinc-400 hover:text-zinc-600 transition-colors"
          >
            <X size={10} /> Clear
          </button>
        )}
      </div>

      {/* Grade groups */}
      <div className="max-h-56 overflow-y-auto p-3 space-y-3">
        {groups.map(([gradeName, gradeSections]) => {
          const allSelected = gradeSections.every((s) => selected.has(s.id));
          return (
            <div key={gradeName}>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="body-font text-[10px] font-bold uppercase tracking-wide text-zinc-400">
                  {gradeName}
                </span>
                <button
                  type="button"
                  onClick={() => toggleGrade(gradeSections)}
                  disabled={disabled}
                  className="body-font text-[10px] font-semibold text-[#427AB5] hover:underline"
                >
                  {allSelected ? "Deselect all" : "Select all"}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {gradeSections.map((s) => {
                  const isSelected = selected.has(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggle(s.id)}
                      disabled={disabled}
                      className={cn(
                        "inline-flex items-center gap-1.5 body-font text-[11px] font-semibold rounded-lg border px-2.5 py-1.5 transition-colors",
                        isSelected
                          ? "border-[#427AB5] bg-[#EEF4FB] text-[#2a5a8a]"
                          : "border-zinc-200 bg-white text-zinc-500 hover:border-zinc-300 hover:bg-zinc-50",
                        disabled && "opacity-50 cursor-not-allowed",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex h-3.5 w-3.5 items-center justify-center rounded border transition-colors",
                          isSelected
                            ? "border-[#427AB5] bg-[#427AB5] text-white"
                            : "border-zinc-300 bg-white",
                        )}
                      >
                        {isSelected && <Check size={9} strokeWidth={3} />}
                      </span>
                      {s.name}
                      {typeof s.studentCount === "number" && (
                        <span className="text-[10px] font-normal text-zinc-400">
                          {s.studentCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
