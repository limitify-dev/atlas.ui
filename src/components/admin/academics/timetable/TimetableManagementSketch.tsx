"use client";

import { useEffect, useMemo, useState } from "react";
import { TableSkeleton } from "@/components/ui/Skeletons";
import {
  CalendarClock,
  ChevronRight,
  Clock3,
  Plus,
  Settings2,
  Trash2,
  X,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import GradeLevelPills from "@/components/admin/academics/shared/GradeLevelPills";
import { getGrades, getSections, type Grade, type Section } from "@/lib/classrooms";
import {
  WEEK_DAYS,
  bulkSetPeriods,
  createPeriod,
  deletePeriod,
  getEntries,
  getPeriods,
  type NewPeriod,
  type TimetableEntry,
  type TimetablePeriod,
} from "@/lib/timetable";

const DEFAULT_PERIODS: NewPeriod[] = [
  { label: "Period 1", startTime: "08:15", endTime: "08:55", orderIndex: 0 },
  { label: "Period 2", startTime: "08:55", endTime: "09:35", orderIndex: 1 },
  { label: "Period 3", startTime: "09:35", endTime: "10:15", orderIndex: 2 },
  { label: "Morning Break", startTime: "10:15", endTime: "10:35", orderIndex: 3, isBreak: true },
  { label: "Period 4", startTime: "10:35", endTime: "11:15", orderIndex: 4 },
  { label: "Period 5", startTime: "11:15", endTime: "11:55", orderIndex: 5 },
  { label: "Lunch", startTime: "11:55", endTime: "13:00", orderIndex: 6, isBreak: true },
  { label: "Period 6", startTime: "13:00", endTime: "13:40", orderIndex: 7 },
  { label: "Period 7", startTime: "13:40", endTime: "14:20", orderIndex: 8 },
];

function PillButton({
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
      className={`inline-flex flex-col items-center rounded-xl border px-3.5 py-2 body-font text-sm font-semibold transition-colors focus:outline-none ${
        active
          ? "border-[#427AB5] bg-[#427AB5] text-white"
          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
      }`}
    >
      <span>{label}</span>
    </button>
  );
}

function SelectorRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="body-font text-xs text-zinc-400 whitespace-nowrap pt-2.5 w-16 shrink-0 text-right">
        {label}
      </span>
      <ChevronRight size={13} className="text-zinc-300 mt-2.5 shrink-0" />
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export default function TimetableManagementSketch() {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [periods, setPeriods] = useState<TimetablePeriod[]>([]);

  const [selectedGradeId, setSelectedGradeId] = useState<string>("");
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");

  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [entriesLoading, setEntriesLoading] = useState(false);

  // Period editor
  const [showPeriods, setShowPeriods] = useState(false);
  const [newPeriod, setNewPeriod] = useState({ label: "", startTime: "08:00", endTime: "08:40", isBreak: false });
  const [periodBusy, setPeriodBusy] = useState(false);


  // ── Initial load ────────────────────────────────────────────────────────────
  useEffect(() => {
    Promise.allSettled([getGrades(), getPeriods()])
      .then(([gradesRes, periodsRes]) => {
        if (gradesRes.status === "fulfilled")
          setGrades(gradesRes.value.items ?? gradesRes.value.data ?? []);
        if (periodsRes.status === "fulfilled") setPeriods(periodsRes.value);
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedGradeId) {
      setSections([]);
      return;
    }
    getSections(selectedGradeId)
      .then((res) => {
        const items = res.items ?? [];
        setSections(items);
        if (items.length === 1) setSelectedSectionId(items[0].id);
      })
      .catch(() => setSections([]));
  }, [selectedGradeId]);

  function reloadEntries(sectionId: string) {
    if (!sectionId) {
      setEntries([]);
      return;
    }
    setEntriesLoading(true);
    getEntries({ sectionId })
      .then(setEntries)
      .catch(() => setEntries([]))
      .finally(() => setEntriesLoading(false));
  }

  useEffect(() => {
    reloadEntries(selectedSectionId);
  }, [selectedSectionId]);

  // ── Derived ─────────────────────────────────────────────────────────────────
  const selectedSection = sections.find((s) => s.id === selectedSectionId) ?? null;

  const entryByCell = useMemo(() => {
    const map = new Map<string, TimetableEntry>();
    for (const e of entries) map.set(`${e.dayOfWeek}|${e.periodId}`, e);
    return map;
  }, [entries]);

  // ── Period handlers ─────────────────────────────────────────────────────────
  async function seedDefaults() {
    setPeriodBusy(true);
    try {
      const created = await bulkSetPeriods(DEFAULT_PERIODS);
      setPeriods(created);
      reloadEntries(selectedSectionId);
    } finally {
      setPeriodBusy(false);
    }
  }

  async function addPeriod() {
    if (!newPeriod.label.trim()) return;
    setPeriodBusy(true);
    try {
      const created = await createPeriod({
        label: newPeriod.label.trim(),
        startTime: newPeriod.startTime,
        endTime: newPeriod.endTime,
        isBreak: newPeriod.isBreak,
        orderIndex: periods.length ? Math.max(...periods.map((p) => p.orderIndex)) + 1 : 0,
      });
      setPeriods((prev) => [...prev, created].sort((a, b) => a.orderIndex - b.orderIndex));
      setNewPeriod({ label: "", startTime: "08:00", endTime: "08:40", isBreak: false });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to add period.");
    } finally {
      setPeriodBusy(false);
    }
  }

  async function removePeriod(id: string) {
    if (!window.confirm("Delete this period? Lessons scheduled in it will be removed.")) return;
    try {
      await deletePeriod(id);
      setPeriods((prev) => prev.filter((p) => p.id !== id));
      reloadEntries(selectedSectionId);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete period.");
    }
  }


  const hasPeriods = periods.length > 0;

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Timetable"
        subtitle="A classroom's timetable is the cumulative view of its teachers' scheduled lessons. Build it per teacher under Academics → Teachers → (teacher) → Timetable. Manage the school's period durations and time slots below."
        breadcrumbs={["Academics", "Timetable"]}
        actions={
          <button
            onClick={() => setShowPeriods((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
          >
            <Settings2 size={13} /> Manage Periods
          </button>
        }
      />

      {/* ── Period editor ───────────────────────────────────────────────────────── */}
      {showPeriods && (
        <SketchCard className="rounded-xl border border-zinc-200/70 bg-white">
          <div className="mb-3 flex items-center gap-2">
            <Clock3 size={15} className="text-[#406AAF]" />
            <h3 className="atlas-font text-sm font-black text-[#1A1020]">Time Periods</h3>
            <span className="body-font text-[11px] text-zinc-400">· customizable for your school</span>
          </div>

          {periods.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-200 p-4 text-center">
              <p className="body-font text-xs text-zinc-500">No periods defined yet.</p>
              <button
                onClick={seedDefaults}
                disabled={periodBusy}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
              >
                <Plus size={12} /> {periodBusy ? "Adding…" : "Add default periods"}
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              {periods.map((p) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 ${
                    p.isBreak ? "border-amber-200 bg-amber-50/60" : "border-zinc-200 bg-zinc-50/60"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="body-font text-xs font-semibold text-[#1A1020]">{p.label}</span>
                    <span className="body-font text-[11px] text-zinc-500">
                      {p.startTime}–{p.endTime}
                    </span>
                    {p.isBreak && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 body-font text-[10px] font-semibold text-amber-700">
                        Break
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => removePeriod(p.id)}
                    className="text-zinc-300 hover:text-rose-500"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Add period row */}
          <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto]">
            <input
              value={newPeriod.label}
              onChange={(e) => setNewPeriod((p) => ({ ...p, label: e.target.value }))}
              placeholder="Label (e.g. Period 8)"
              className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
            />
            <input
              type="time"
              value={newPeriod.startTime}
              onChange={(e) => setNewPeriod((p) => ({ ...p, startTime: e.target.value }))}
              className="rounded-lg border border-zinc-200 px-2 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
            />
            <input
              type="time"
              value={newPeriod.endTime}
              onChange={(e) => setNewPeriod((p) => ({ ...p, endTime: e.target.value }))}
              className="rounded-lg border border-zinc-200 px-2 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
            />
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs text-zinc-600">
              <input
                type="checkbox"
                checked={newPeriod.isBreak}
                onChange={(e) => setNewPeriod((p) => ({ ...p, isBreak: e.target.checked }))}
                className="h-4 w-4 accent-[#406AAF]"
              />
              Break
            </label>
            <button
              onClick={addPeriod}
              disabled={periodBusy || !newPeriod.label.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-50"
            >
              <Plus size={12} /> Add
            </button>
          </div>
        </SketchCard>
      )}

      {/* ── Classroom selector ────────────────────────────────────────────────── */}
      <SketchCard className="rounded-xl border border-zinc-200/70 bg-white">
        <div className="mb-4 flex items-center justify-between">
          <p className="body-font text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Select Classroom
          </p>
          {selectedGradeId && (
            <button
              onClick={() => {
                setSelectedGradeId("");
                setSelectedSectionId("");
                setSections([]);
              }}
              className="inline-flex items-center gap-1 body-font text-xs text-zinc-400 hover:text-zinc-600"
            >
              <X size={11} /> Clear
            </button>
          )}
        </div>
        {isLoading ? (
          <TableSkeleton columns={6} />
        ) : (
          <div className="space-y-3">
            {grades.length > 0 && (
              <GradeLevelPills
                grades={grades}
                value={selectedGradeId}
                onChange={(id) => {
                  if (id === selectedGradeId) return;
                  setSelectedGradeId(id);
                  setSelectedSectionId("");
                }}
              />
            )}

            {selectedGradeId && sections.length > 1 && (
              <SelectorRow label="Class">
                {sections.map((s) => (
                  <PillButton
                    key={s.id}
                    label={s.name}
                    active={selectedSectionId === s.id}
                    onClick={() => setSelectedSectionId(s.id)}
                  />
                ))}
              </SelectorRow>
            )}

            {selectedSection && (
              <div className="mt-1 flex items-center gap-2 rounded-xl bg-zinc-50 border border-zinc-100 px-3 py-2">
                <span className="body-font text-xs text-zinc-500">Viewing:</span>
                <span className="body-font text-xs font-semibold text-[#1A1020]">
                  {grades.find((g) => g.id === selectedGradeId)?.name ?? ""}{" "}
                  {selectedSection.name}
                </span>
              </div>
            )}
          </div>
        )}
      </SketchCard>

      {/* ── Grid ──────────────────────────────────────────────────────────────── */}
      {!selectedSectionId ? (
        <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-10 text-center">
          <CalendarClock size={22} className="mx-auto mb-3 text-zinc-300" />
          <p className="body-font text-sm font-semibold text-zinc-600">
            Select a classroom to build its timetable
          </p>
        </SketchCard>
      ) : !hasPeriods ? (
        <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-10 text-center">
          <Clock3 size={22} className="mx-auto mb-3 text-zinc-300" />
          <p className="body-font text-sm font-semibold text-zinc-600">No time periods defined</p>
          <p className="body-font mt-1 text-xs text-zinc-400">
            Open “Manage Periods” to set your school’s daily schedule first.
          </p>
          <button
            onClick={() => setShowPeriods(true)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white"
          >
            <Settings2 size={12} /> Manage Periods
          </button>
        </SketchCard>
      ) : (
        <SketchCard className="rounded-xl bg-white p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-245 border-collapse body-font text-xs">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 border-b border-zinc-200 bg-white px-3 py-3 text-left font-semibold text-zinc-500">
                    Period
                  </th>
                  {WEEK_DAYS.map((d) => (
                    <th
                      key={d.value}
                      className="border-b border-l border-zinc-100 px-3 py-3 text-left font-semibold text-zinc-500"
                    >
                      {d.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periods.map((period) =>
                  period.isBreak ? (
                    <tr key={period.id} className="bg-amber-50/50">
                      <td className="sticky left-0 z-10 border-b border-zinc-100 bg-amber-50/50 px-3 py-2 font-semibold text-amber-700">
                        {period.label}
                        <span className="block text-[10px] font-normal text-amber-600">
                          {period.startTime}–{period.endTime}
                        </span>
                      </td>
                      <td colSpan={WEEK_DAYS.length} className="border-b border-l border-zinc-100 px-3 py-2 text-amber-600">
                        Break
                      </td>
                    </tr>
                  ) : (
                    <tr key={period.id}>
                      <td className="sticky left-0 z-10 border-b border-zinc-100 bg-white px-3 py-2 font-semibold text-[#1A1020]">
                        {period.label}
                        <span className="block text-[10px] font-normal text-zinc-400">
                          {period.startTime}–{period.endTime}
                        </span>
                      </td>
                      {WEEK_DAYS.map((d) => {
                        const entry = entryByCell.get(`${d.value}|${period.id}`);
                        return (
                          <td
                            key={d.value}
                            className="border-b border-l border-zinc-100 px-1.5 py-1.5 align-top"
                          >
                            <div
                              className={`w-full rounded-lg px-2.5 py-2 text-left ${
                                entry
                                  ? "border border-[#CFE1F7] bg-[#EEF4FB]"
                                  : "border border-dashed border-zinc-100 text-zinc-300"
                              }`}
                            >
                              {entry ? (
                                <>
                                  <p className="font-semibold text-[#1A1020]">
                                    {entry.subject?.name ?? "Lesson"}
                                  </p>
                                  <p className="text-[10px] text-zinc-500">
                                    {entry.teacher
                                      ? `${entry.teacher.firstName} ${entry.teacher.lastName}`
                                      : "No teacher"}
                                    {entry.room ? ` · ${entry.room}` : ""}
                                  </p>
                                </>
                              ) : (
                                <span className="text-[11px]">Free</span>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
          {entriesLoading && (
            <p className="border-t border-zinc-100 px-4 py-2 body-font text-[11px] text-zinc-400">
              Updating…
            </p>
          )}
        </SketchCard>
      )}
    </div>
  );
}
