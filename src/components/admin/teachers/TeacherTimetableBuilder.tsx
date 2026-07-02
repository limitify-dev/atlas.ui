"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { api } from "@/lib/api";
import {
  WEEK_DAYS,
  createEntry,
  deleteEntry,
  getEntries,
  getPeriods,
  updateEntry,
  type DayOfWeek,
  type TimetableEntry,
  type TimetablePeriod,
} from "@/lib/timetable";

type Section = {
  id: string;
  name: string;
  gradeId: string;
  grade?: { id: string; name: string; code?: string };
};
type Subject = { id: string; name: string; code: string; gradeId: string };

/**
 * Editable weekly timetable for a single teacher. Lessons are scheduled from the
 * teacher's own assigned classes/subjects and propagate to each classroom's
 * timetable automatically (same entry, keyed by section).
 */
export default function TeacherTimetableBuilder({ teacherId }: { teacherId: string }) {
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [periods, setPeriods] = useState<TimetablePeriod[]>([]);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [editing, setEditing] = useState<{ periodId: string; day: DayOfWeek } | null>(null);
  const [draft, setDraft] = useState<{ sectionId: string; subjectId: string; room: string }>({
    sectionId: "",
    subjectId: "",
    room: "",
  });
  const [busy, setBusy] = useState(false);
  const [cellError, setCellError] = useState<string | null>(null);

  // Drag & drop (move a lesson to another slot)
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [dropKey, setDropKey] = useState<string | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);

  // Slots where one of this teacher's classes is already taken by another teacher
  type BusyClass = { sectionId: string; label: string; teacher: string };
  const [classBusy, setClassBusy] = useState<Map<string, BusyClass[]>>(new Map());

  function reloadTimetable() {
    return getEntries({ teacherId })
      .then(setTimetable)
      .catch(() => setTimetable([]));
  }

  useEffect(() => {
    if (!teacherId) return;
    setIsLoading(true);
    Promise.allSettled([
      api.get<any>(`/academics/teacher-alignments/${teacherId}`),
      getPeriods(),
      getEntries({ teacherId }),
    ])
      .then(([alignRes, periodsRes, entriesRes]) => {
        if (alignRes.status === "fulfilled") {
          setSections(alignRes.value.data?.sections ?? []);
          setSubjects(alignRes.value.data?.subjects ?? []);
        }
        if (periodsRes.status === "fulfilled") setPeriods(periodsRes.value);
        if (entriesRes.status === "fulfilled") setTimetable(entriesRes.value);
      })
      .finally(() => setIsLoading(false));
  }, [teacherId]);

  // Fetch lessons for each of this teacher's classes (taught by anyone) so we can
  // flag slots already taken by a shared class.
  useEffect(() => {
    if (sections.length === 0) {
      setClassBusy(new Map());
      return;
    }
    let cancelled = false;
    Promise.allSettled(sections.map((s) => getEntries({ sectionId: s.id }))).then(
      (results) => {
        if (cancelled) return;
        const map = new Map<string, BusyClass[]>();
        results.forEach((r, i) => {
          if (r.status !== "fulfilled") return;
          const section = sections[i];
          const label = `${section.grade?.code ? `${section.grade.code} ` : ""}${section.name}`;
          for (const e of r.value) {
            if (e.teacherId === teacherId) continue; // own lessons are shown directly
            const key = `${e.dayOfWeek}|${e.periodId}`;
            const arr = map.get(key) ?? [];
            arr.push({
              sectionId: e.sectionId,
              label,
              teacher: e.teacher ? `${e.teacher.firstName} ${e.teacher.lastName}` : "",
            });
            map.set(key, arr);
          }
        });
        setClassBusy(map);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [sections, teacherId]);

  const entryByCell = useMemo(() => {
    const map = new Map<string, TimetableEntry>();
    for (const e of timetable) map.set(`${e.dayOfWeek}|${e.periodId}`, e);
    return map;
  }, [timetable]);

  const sectionLabel = (s: Section) =>
    `${s.grade?.code ? `${s.grade.code} ` : ""}${s.name}`;

  const draftSection = sections.find((s) => s.id === draft.sectionId);
  const subjectsForDraft = useMemo(
    () => (draftSection ? subjects.filter((s) => s.gradeId === draftSection.gradeId) : subjects),
    [subjects, draftSection],
  );

  // Classes already taken at the slot being edited (can't double-book a class)
  const editingBusyIds = useMemo(() => {
    if (!editing) return new Set<string>();
    const busy = classBusy.get(`${editing.day}|${editing.periodId}`) ?? [];
    return new Set(busy.map((b) => b.sectionId));
  }, [editing, classBusy]);

  function openCell(periodId: string, day: DayOfWeek) {
    const existing = entryByCell.get(`${day}|${periodId}`);
    setEditing({ periodId, day });
    setCellError(null);
    setDraft({
      sectionId: existing?.sectionId ?? "",
      subjectId: existing?.subjectId ?? "",
      room: existing?.room ?? "",
    });
  }

  async function saveCell() {
    if (!editing) return;
    if (!draft.sectionId) {
      setCellError("Choose one of this teacher's classes.");
      return;
    }
    setBusy(true);
    setCellError(null);
    const existing = entryByCell.get(`${editing.day}|${editing.periodId}`);
    try {
      if (existing) {
        await updateEntry(existing.id, {
          subjectId: draft.subjectId || null,
          room: draft.room || null,
          periodId: editing.periodId,
          dayOfWeek: editing.day,
        });
      } else {
        await createEntry({
          sectionId: draft.sectionId,
          periodId: editing.periodId,
          dayOfWeek: editing.day,
          subjectId: draft.subjectId || undefined,
          teacherId,
          room: draft.room || undefined,
        });
      }
      setEditing(null);
      await reloadTimetable();
    } catch (err) {
      setCellError(err instanceof Error ? err.message : "Failed to save lesson.");
    } finally {
      setBusy(false);
    }
  }

  async function clearCell() {
    if (!editing) return;
    const existing = entryByCell.get(`${editing.day}|${editing.periodId}`);
    if (!existing) {
      setEditing(null);
      return;
    }
    setBusy(true);
    try {
      await deleteEntry(existing.id);
      setEditing(null);
      await reloadTimetable();
    } finally {
      setBusy(false);
    }
  }

  // ── Drag & drop: move a lesson to another slot (swap if occupied) ────────────
  function onDragStart(e: React.DragEvent, key: string) {
    if (!entryByCell.get(key)) return;
    setDraggingKey(key);
    setMoveError(null);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", key);
  }

  function onDragOver(e: React.DragEvent, key: string) {
    if (!draggingKey) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dropKey !== key) setDropKey(key);
  }

  function onDragEnd() {
    setDraggingKey(null);
    setDropKey(null);
  }

  async function onDrop(e: React.DragEvent, targetDay: DayOfWeek, targetPeriodId: string) {
    e.preventDefault();
    const srcKey = draggingKey ?? e.dataTransfer.getData("text/plain");
    setDraggingKey(null);
    setDropKey(null);
    if (!srcKey) return;

    const [srcDay, srcPeriodId] = srcKey.split("|") as [DayOfWeek, string];
    if (srcDay === targetDay && srcPeriodId === targetPeriodId) return;

    const source = entryByCell.get(srcKey);
    if (!source) return;
    const target = entryByCell.get(`${targetDay}|${targetPeriodId}`);

    setBusy(true);
    setMoveError(null);
    try {
      if (!target) {
        // Move into a free slot
        await updateEntry(source.id, { periodId: targetPeriodId, dayOfWeek: targetDay });
      } else {
        // Swap two lessons — delete both first to avoid slot-uniqueness conflicts
        await deleteEntry(source.id);
        await deleteEntry(target.id);
        await createEntry({
          sectionId: source.sectionId,
          periodId: targetPeriodId,
          dayOfWeek: targetDay,
          subjectId: source.subjectId ?? undefined,
          teacherId,
          room: source.room ?? undefined,
        });
        await createEntry({
          sectionId: target.sectionId,
          periodId: srcPeriodId,
          dayOfWeek: srcDay,
          subjectId: target.subjectId ?? undefined,
          teacherId,
          room: target.room ?? undefined,
        });
      }
      await reloadTimetable();
    } catch (err) {
      setMoveError(err instanceof Error ? err.message : "Couldn't move the lesson.");
      await reloadTimetable();
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) {
    return <p className="body-font text-sm text-zinc-400">Loading timetable…</p>;
  }

  if (sections.length === 0) {
    return (
      <p className="body-font text-sm text-zinc-400">
        Assign this teacher to classes &amp; subjects above, save, then schedule their lessons here.
      </p>
    );
  }

  if (periods.length === 0) {
    return (
      <p className="body-font text-sm text-zinc-400">
        No time periods defined. Set up periods under Academics → Timetable first.
      </p>
    );
  }

  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="body-font text-[11px] text-zinc-400">
          Click a slot to edit · drag to move (drop on a lesson to swap) ·{" "}
          <span className="text-amber-600">amber</span> = one of this teacher’s classes is already taken then.
        </p>
        {moveError && (
          <p className="body-font text-[11px] font-semibold text-rose-600">{moveError}</p>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-200 border-collapse body-font text-xs">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 border-b border-zinc-200 bg-white px-3 py-3 text-left font-semibold text-zinc-500">
                Period
              </th>
              {WEEK_DAYS.map((d) => (
                <th key={d.value} className="border-b border-l border-zinc-100 px-3 py-3 text-left font-semibold text-zinc-500">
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
                    const cellKey = `${d.value}|${period.id}`;
                    const entry = entryByCell.get(cellKey);
                    const busy = classBusy.get(cellKey) ?? [];
                    const isDropTarget = dropKey === cellKey && draggingKey !== cellKey;
                    return (
                      <td
                        key={d.value}
                        onDragOver={(e) => onDragOver(e, cellKey)}
                        onDrop={(e) => onDrop(e, d.value, period.id)}
                        className={`border-b border-l border-zinc-100 px-1.5 py-1.5 align-top ${
                          isDropTarget ? "bg-[#F3F8FF]" : ""
                        }`}
                      >
                        <button
                          draggable={!!entry}
                          onDragStart={(e) => onDragStart(e, cellKey)}
                          onDragEnd={onDragEnd}
                          onClick={() => openCell(period.id, d.value)}
                          className={`w-full rounded-lg px-2.5 py-2 text-left transition-colors ${
                            entry
                              ? `cursor-grab border border-[#CFE1F7] bg-[#EEF4FB] hover:bg-[#E3EEFB] active:cursor-grabbing ${
                                  draggingKey === cellKey ? "opacity-50" : ""
                                }`
                              : "border border-dashed border-zinc-200 text-zinc-400 hover:border-zinc-300 hover:bg-zinc-50"
                          }`}
                        >
                          {entry ? (
                            <>
                              <p className="font-semibold text-[#1A1020]">{entry.subject?.name ?? "Lesson"}</p>
                              <p className="text-[10px] text-zinc-500">
                                {entry.section
                                  ? `${entry.section.grade?.code ? `${entry.section.grade.code} ` : ""}${entry.section.name}`
                                  : ""}
                                {entry.room ? ` · ${entry.room}` : ""}
                              </p>
                            </>
                          ) : busy.length > 0 ? (
                            <>
                              <div className="space-y-0.5">
                                {busy.slice(0, 2).map((b, i) => (
                                  <p
                                    key={i}
                                    title={`${b.label} is busy${b.teacher ? ` · ${b.teacher}` : ""}`}
                                    className="flex items-center gap-1 truncate rounded bg-amber-50 px-1 py-0.5 text-[9px] font-medium text-amber-700"
                                  >
                                    <span className="h-1 w-1 shrink-0 rounded-full bg-amber-500" />
                                    {b.label} busy
                                  </p>
                                ))}
                                {busy.length > 2 && (
                                  <p className="text-[9px] text-zinc-400">+{busy.length - 2} more</p>
                                )}
                              </div>
                            </>
                          ) : (
                            <span className="text-[11px]">+ Add</span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-zinc-200/70 p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                {WEEK_DAYS.find((d) => d.value === editing.day)?.label} ·{" "}
                {periods.find((p) => p.id === editing.periodId)?.label}
              </h3>
              <button onClick={() => setEditing(null)} className="text-zinc-400 hover:text-zinc-600">
                <X size={15} />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Class *</span>
                <select
                  value={draft.sectionId}
                  onChange={(e) => setDraft((d) => ({ ...d, sectionId: e.target.value, subjectId: "" }))}
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                >
                  <option value="">— Select class —</option>
                  {sections.map((s) => {
                    const isBusy = editingBusyIds.has(s.id) && s.id !== draft.sectionId;
                    return (
                      <option key={s.id} value={s.id} disabled={isBusy}>
                        {sectionLabel(s)}
                        {isBusy ? " (busy this slot)" : ""}
                      </option>
                    );
                  })}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Subject</span>
                <select
                  value={draft.subjectId}
                  onChange={(e) => setDraft((d) => ({ ...d, subjectId: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                >
                  <option value="">— Select subject —</option>
                  {subjectsForDraft.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Room (optional)</span>
                <input
                  value={draft.room}
                  onChange={(e) => setDraft((d) => ({ ...d, room: e.target.value }))}
                  placeholder="e.g. Lab 2"
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                />
              </label>

              {cellError && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 body-font text-xs font-semibold text-rose-700">
                  {cellError}
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                onClick={clearCell}
                disabled={busy}
                className="rounded-lg border border-rose-200 px-3 py-2 body-font text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
              >
                Clear slot
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  onClick={saveCell}
                  disabled={busy}
                  className="rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
                >
                  {busy ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
