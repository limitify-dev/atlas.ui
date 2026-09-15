"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronRight, Loader2, LogIn, LogOut } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import GradeLevelPills from "@/components/admin/academics/shared/GradeLevelPills";
import SketchCard from "@/components/admin/common/SketchCard";
import { TableSkeleton } from "@/components/ui/Skeletons";
import {
  getGrades,
  getSections,
  type Grade,
  type Section,
} from "@/lib/classrooms";
import {
  getSchoolEntryRoster,
  recordManualEntry,
  type EntryStatus,
  type RosterRow,
} from "@/lib/school-entry";

function SelectorRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="body-font text-xs text-zinc-400 whitespace-nowrap pt-2.5 w-20 shrink-0 text-right">
        {label}
      </span>
      <ChevronRight size={13} className="text-zinc-300 mt-2.5 shrink-0" />
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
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

const STATUSES: { value: EntryStatus; label: string; active: string }[] = [
  {
    value: "PRESENT",
    label: "P",
    active: "border-emerald-500 bg-emerald-500 text-white",
  },
  {
    value: "ABSENT",
    label: "A",
    active: "border-rose-500 bg-rose-500 text-white",
  },
  {
    value: "LATE",
    label: "L",
    active: "border-amber-500 bg-amber-500 text-white",
  },
  {
    value: "EXCUSED",
    label: "E",
    active: "border-indigo-500 bg-indigo-500 text-white",
  },
];

function fmtTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** The P / A / L / E status picker — compact squares, slightly larger tap
 *  targets on mobile. */
function StatusButtons({
  row,
  savingId,
  onPick,
}: {
  row: RosterRow;
  savingId: string | null;
  onPick: (row: RosterRow, status: EntryStatus) => void;
}) {
  const st = row.entry?.status;
  const saving = savingId === row.studentId;
  return (
    <div className="flex items-center gap-1">
      {STATUSES.map((s) => (
        <button
          key={s.value}
          onClick={() => onPick(row, s.value)}
          disabled={saving}
          aria-label={s.value}
          className={`h-8 w-8 rounded-lg border body-font text-xs font-bold transition-colors disabled:opacity-40 sm:h-7 sm:w-7 ${
            st === s.value
              ? s.active
              : "border-zinc-200 text-zinc-500 hover:border-zinc-300"
          }`}
        >
          {s.label}
        </button>
      ))}
      {saving && (
        <Loader2
          size={13}
          className="ml-1 shrink-0 animate-spin text-zinc-400"
        />
      )}
      {st && !saving && (
        <Check size={13} className="ml-1 shrink-0 text-emerald-500" />
      )}
    </div>
  );
}

export default function CheckInBoardSketch() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  // null ⇒ "use the default" (lowest grade / first class). Set explicitly by
  // the pills; effective values are derived so no sync effect is needed.
  const [gradeId, setGradeId] = useState<string | null>(null);
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [rows, setRows] = useState<RosterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    getGrades()
      .then((r) =>
        setGrades((r.items ?? []).slice().sort((a, b) => a.level - b.level)),
      )
      .catch(() => {});
    getSections()
      .then((r) => setSections(r.items ?? []))
      .catch(() => {});
  }, []);

  // Always land on a concrete grade / class — there is no "all" view.
  const effGradeId = gradeId ?? grades[0]?.id ?? "";
  const filteredSections = useMemo(
    () =>
      effGradeId ? sections.filter((s) => s.gradeId === effGradeId) : sections,
    [sections, effGradeId],
  );
  const effSectionId =
    sectionId && filteredSections.some((s) => s.id === sectionId)
      ? sectionId
      : (filteredSections[0]?.id ?? "");

  useEffect(() => {
    if (!effSectionId) return;
    let live = true;
    getSchoolEntryRoster({ date, sectionId: effSectionId })
      .then((r) => live && setRows(r))
      .catch(() => live && setRows([]))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [date, effSectionId, reloadKey]);

  async function setStatus(row: RosterRow, status: EntryStatus) {
    setSavingId(row.studentId);
    // optimistic
    setRows((prev) =>
      prev.map((r) =>
        r.studentId === row.studentId
          ? {
              ...r,
              entry: {
                ...(r.entry ?? {
                  id: "tmp",
                  studentId: r.studentId,
                  date,
                  checkInAt: null,
                  checkOutAt: null,
                  checkInMethod: "MANUAL",
                  checkOutMethod: null,
                  checkInLocation: null,
                  checkOutLocation: null,
                  remarks: null,
                }),
                status,
              },
            }
          : r,
      ),
    );
    try {
      const saved = await recordManualEntry({
        studentId: row.studentId,
        date,
        status,
      });
      setRows((prev) =>
        prev.map((r) =>
          r.studentId === row.studentId ? { ...r, entry: saved } : r,
        ),
      );
    } catch {
      setReloadKey((k) => k + 1);
    } finally {
      setSavingId(null);
    }
  }

  const counts = useMemo(() => {
    let onCampus = 0;
    let out = 0;
    let noEntry = 0;
    for (const r of rows) {
      if (!r.entry?.checkInAt && !r.entry?.status) noEntry += 1;
      else if (r.entry?.checkOutAt) out += 1;
      else onCampus += 1;
    }
    return { onCampus, out, noEntry, total: rows.length };
  }, [rows]);

  // Group the roster by classroom for a scannable board.
  const groups = useMemo(() => {
    const map = new Map<
      string,
      { label: string; sortKey: string; rows: RosterRow[] }
    >();
    for (const r of rows) {
      const label =
        `${r.grade?.code ?? r.grade?.name ?? ""}${r.section?.name ?? ""}`.trim() ||
        "Unassigned";
      const g = map.get(label) ?? {
        label,
        sortKey: `${r.grade?.name ?? "zz"}${r.section?.name ?? ""}`,
        rows: [],
      };
      g.rows.push(r);
      map.set(label, g);
    }
    return Array.from(map.values()).sort((a, b) =>
      a.sortKey.localeCompare(b.sortKey),
    );
  }, [rows]);

  const inputCls =
    "rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-[16px] text-zinc-700 outline-none focus:border-[#406AAF] sm:text-sm";

  const today = new Date().toISOString().slice(0, 10);
  const isToday = date === today;

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-8">
      <AcademicsSectionHeader
        title="Campus Entry"
        subtitle="Every student's campus entry for the selected day. Override manually where a gate scan is missing."
        breadcrumbs={["Attendance", "Campus Entry"]}
      />

      <SketchCard className="bg-white border border-zinc-200/70">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <label className="body-font text-xs font-medium text-zinc-500">
            Date
            <div className="mt-1 flex items-center gap-2">
              <input
                type="date"
                value={date}
                max={today}
                onChange={(e) => setDate(e.target.value)}
                className={`block ${inputCls}`}
              />
              <button
                type="button"
                onClick={() => setDate(today)}
                disabled={isToday}
                className="shrink-0 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-zinc-50 disabled:opacity-40"
              >
                Today
              </button>
            </div>
          </label>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 body-font text-xs text-zinc-500 sm:pt-6">
            <span className="inline-flex items-center gap-1.5">
              <LogIn size={13} className="text-emerald-600" /> {counts.onCampus}{" "}
              on campus
            </span>
            <span className="inline-flex items-center gap-1.5">
              <LogOut size={13} className="text-amber-600" /> {counts.out} out
            </span>
            <span className="text-zinc-400">{counts.noEntry} no entry</span>
          </div>
        </div>

        <div className="mt-4 space-y-3 border-t border-zinc-100 pt-4">
          {grades.length > 0 && (
            <GradeLevelPills
              grades={grades}
              value={effGradeId}
              onChange={(id) => {
                setGradeId(id);
                setSectionId(null);
              }}
            />
          )}
          {effGradeId && filteredSections.length > 0 && (
            <SelectorRow label="Class">
              {filteredSections.map((s) => (
                <Pill
                  key={s.id}
                  label={s.name}
                  active={effSectionId === s.id}
                  onClick={() => setSectionId(s.id)}
                />
              ))}
            </SelectorRow>
          )}
        </div>
      </SketchCard>

      <SketchCard className="bg-white border border-zinc-200/70">
        {loading && effSectionId ? (
          <TableSkeleton columns={3} minWidth="320px" />
        ) : rows.length === 0 ? (
          <p className="body-font text-sm text-zinc-400 py-10 text-center">
            No students for this selection.
          </p>
        ) : (
          <div className="space-y-5">
            {groups.map((group) => {
              const gOn = group.rows.filter(
                (r) => r.entry?.checkInAt && !r.entry?.checkOutAt,
              ).length;
              const gNone = group.rows.filter(
                (r) => !r.entry?.checkInAt && !r.entry?.status,
              ).length;
              return (
                <div key={group.label}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b-2 border-zinc-200 px-3 pb-1.5">
                    <span className="atlas-font text-sm font-black text-[#1A1020]">
                      {group.label}
                      <span className="ml-2 body-font text-xs font-medium text-zinc-400">
                        {group.rows.length} student
                        {group.rows.length === 1 ? "" : "s"}
                      </span>
                    </span>
                    <span className="body-font text-xs text-zinc-500">
                      {gOn} on campus · {gNone} no entry
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full body-font text-sm">
                      <thead className="hidden sm:table-header-group">
                        <tr className="border-b border-zinc-100 text-left text-[11px] uppercase tracking-wide text-zinc-400">
                          <th className="px-3 py-2 font-semibold">Student</th>
                          <th className="px-3 py-2 font-semibold">Check-in</th>
                          <th className="px-3 py-2 font-semibold">Check-out</th>
                          <th className="px-3 py-2 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {group.rows.map((row) => (
                          <tr
                            key={row.studentId}
                            className="align-top text-[#1A1020]"
                          >
                            <td className="px-3 py-2.5">
                              <div className="font-semibold">{row.name}</div>
                              <div className="text-[11px] text-zinc-400">
                                <span className="font-mono">
                                  {row.displayId}
                                </span>
                                <span className="sm:hidden">
                                  {" · in "}
                                  {fmtTime(row.entry?.checkInAt ?? null)}
                                  {" · out "}
                                  {fmtTime(row.entry?.checkOutAt ?? null)}
                                </span>
                              </div>
                            </td>
                            <td className="hidden px-3 py-2.5 text-zinc-500 sm:table-cell">
                              {fmtTime(row.entry?.checkInAt ?? null)}
                            </td>
                            <td className="hidden px-3 py-2.5 text-zinc-500 sm:table-cell">
                              {fmtTime(row.entry?.checkOutAt ?? null)}
                            </td>
                            <td className="px-3 py-2.5">
                              <StatusButtons
                                row={row}
                                savingId={savingId}
                                onPick={setStatus}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SketchCard>
    </div>
  );
}
