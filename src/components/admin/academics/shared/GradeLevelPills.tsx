"use client";

import { ChevronRight } from "lucide-react";
import type { Grade } from "@/lib/classrooms";

/**
 * Grade selector that groups grade pills under their education level
 * (Nursery / Primary / Ordinary Level / Advanced Level) so the level is visible.
 * Matches the Attendance/Timetable pill styling.
 */

const LEVEL_ORDER = ["NURSERY", "PRIMARY", "ORDINARY", "ADVANCED"] as const;
const LEVEL_LABELS: Record<string, string> = {
  NURSERY: "Nursery",
  PRIMARY: "Primary",
  ORDINARY: "Ordinary Level",
  ADVANCED: "Advanced Level",
};

function levelOf(g: Grade): string {
  return (g as any).educationLevel || (g as any).schoolLevel || "OTHER";
}

function Pill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center rounded-xl border px-3.5 py-2 body-font text-sm font-semibold transition-colors focus:outline-none ${
        active
          ? "border-[#427AB5] bg-[#427AB5] text-white"
          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
      }`}
    >
      {label}
    </button>
  );
}

export default function GradeLevelPills({
  grades,
  value,
  onChange,
  allLabel,
}: {
  grades: Grade[];
  /** selected grade id, or "" for none / all */
  value: string;
  onChange: (gradeId: string) => void;
  /** when provided, shows an "All" pill that sets value to "" */
  allLabel?: string;
}) {
  // Group grades by education level, preserving a sensible level order.
  const groups: { level: string; label: string; grades: Grade[] }[] = LEVEL_ORDER.map(
    (level) => ({
      level: level as string,
      label: LEVEL_LABELS[level],
      grades: grades
        .filter((g) => levelOf(g) === level)
        .sort((a, b) => (a.level ?? 0) - (b.level ?? 0)),
    }),
  ).filter((grp) => grp.grades.length > 0);

  // Any grades with an unrecognised level fall into an "Other" bucket.
  const known = new Set(LEVEL_ORDER as readonly string[]);
  const other = grades.filter((g) => !known.has(levelOf(g)));
  if (other.length > 0) {
    groups.push({ level: "OTHER", label: "Other", grades: other });
  }

  return (
    <div className="space-y-3">
      {allLabel && (
        <div className="flex items-start gap-3">
          <span className="body-font text-xs text-zinc-400 whitespace-nowrap pt-2.5 w-20 shrink-0 text-right">
            Grade
          </span>
          <ChevronRight size={13} className="text-zinc-300 mt-2.5 shrink-0" />
          <div className="flex flex-wrap gap-2">
            <Pill label={allLabel} active={value === ""} onClick={() => onChange("")} />
          </div>
        </div>
      )}

      {groups.map((grp) => (
        <div key={grp.level} className="flex items-start gap-3">
          <span className="body-font text-[11px] font-semibold uppercase tracking-wide text-zinc-400 whitespace-nowrap pt-2.5 w-20 shrink-0 text-right">
            {grp.label}
          </span>
          <ChevronRight size={13} className="text-zinc-300 mt-2.5 shrink-0" />
          <div className="flex flex-wrap gap-2">
            {grp.grades.map((g) => (
              <Pill
                key={g.id}
                label={g.name}
                active={value === g.id}
                onClick={() => onChange(g.id)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
