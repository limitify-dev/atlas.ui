"use client";

import { useEffect, useMemo, useState } from "react";
import { TableSkeleton } from "@/components/ui/Skeletons";
import {
  CalendarClock,
  Check,
  ChevronRight,
  Clock3,
  Pencil,
  Plus,
  Printer,
  Settings2,
  Trash2,
  X,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import GradeLevelPills from "@/components/admin/academics/shared/GradeLevelPills";
import { useAuth } from "@/context/AuthContext";
import {
  getGrades,
  getSections,
  getSubjects,
  type Grade,
  type Section,
  type Subject,
} from "@/lib/classrooms";
import { getTeachers, type Teacher } from "@/lib/teachers";
import {
  WEEK_DAYS,
  bulkSetPeriods,
  createEntry,
  createPeriod,
  deleteEntry,
  deletePeriod,
  getEntries,
  getPeriods,
  updateEntry,
  updatePeriod,
  type DayOfWeek,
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

// ── Time helpers ────────────────────────────────────────────────────────────────
const DAY_MAX = 24 * 60 - 1;
const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
const toHHMM = (min: number) => {
  const clamped = Math.max(0, Math.min(DAY_MAX, Math.round(min)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

/**
 * Apply an edit to one period and slide every later period (by orderIndex) so the
 * day stays contiguous — each following slot keeps its own duration and starts
 * when the previous one ends. Periods before the edited one are untouched.
 */
function cascadePeriodEdit(
  periods: TimetablePeriod[],
  editedId: string,
  next: { label: string; startTime: string; endTime: string; isBreak: boolean },
): TimetablePeriod[] {
  const ordered = [...periods].sort((a, b) => a.orderIndex - b.orderIndex);
  let cursor: number | null = null;
  return ordered.map((p) => {
    if (p.id === editedId) {
      cursor = toMin(next.endTime);
      return { ...p, ...next };
    }
    if (cursor === null) return p; // before the edited slot — leave as-is
    const dur = Math.max(1, toMin(p.endTime) - toMin(p.startTime));
    const start = cursor;
    const end = Math.min(DAY_MAX, start + dur);
    cursor = end;
    return { ...p, startTime: toHHMM(start), endTime: toHHMM(end) };
  });
}

const NEW_ROW_ID = "__new__";
type DraftRow = TimetablePeriod & { __new?: boolean };

/**
 * Insert a brand-new period above/below a reference slot. The new slot borrows
 * the neighbouring boundary time (ref.start for "above", ref.end for "below"),
 * then every period after it slides so the day stays contiguous — each keeps its
 * own duration. Returns the full re-indexed list with the new row tagged.
 */
function buildInsertedList(
  periods: TimetablePeriod[],
  refId: string,
  position: "above" | "below",
  draft: { label: string; durationMin: number; isBreak: boolean },
): DraftRow[] | null {
  const ordered = [...periods].sort((a, b) => a.orderIndex - b.orderIndex);
  const refIdx = ordered.findIndex((p) => p.id === refId);
  if (refIdx === -1) return null;
  const ref = ordered[refIdx];
  const insertAt = position === "above" ? refIdx : refIdx + 1;
  const startMin = position === "above" ? toMin(ref.startTime) : toMin(ref.endTime);
  const dur = Math.max(1, draft.durationMin);

  const newRow: DraftRow = {
    ...ref,
    id: NEW_ROW_ID,
    label: draft.label,
    startTime: toHHMM(startMin),
    endTime: toHHMM(startMin + dur),
    isBreak: draft.isBreak,
    orderIndex: insertAt,
    __new: true,
  };

  const merged: DraftRow[] = [
    ...ordered.slice(0, insertAt),
    newRow,
    ...ordered.slice(insertAt),
  ];

  let cursor = startMin + dur;
  const laidOut = merged.map((p, i) => {
    if (i <= insertAt) return { ...p, orderIndex: i };
    const d = Math.max(1, toMin(p.endTime) - toMin(p.startTime));
    const s = cursor;
    const e = Math.min(DAY_MAX, s + d);
    cursor = e;
    return { ...p, orderIndex: i, startTime: toHHMM(s), endTime: toHHMM(e) };
  });
  return renumberPeriods(laidOut);
}

/**
 * Number the teaching periods sequentially ("Period 1", "Period 2", …) in
 * timetable order. Breaks are skipped and keep their own name.
 */
function renumberPeriods<
  T extends { label: string; isBreak: boolean; orderIndex: number },
>(list: T[]): T[] {
  const ordered = [...list].sort((a, b) => a.orderIndex - b.orderIndex);
  let n = 0;
  return ordered.map((p) => {
    if (p.isBreak) return p;
    n += 1;
    const label = `Period ${n}`;
    return p.label === label ? p : { ...p, label };
  });
}

/** How many teaching periods precede a given insertion index (for the label preview). */
function autoNumberAt(
  periods: TimetablePeriod[],
  refId: string,
  position: "above" | "below",
): number {
  const ordered = [...periods].sort((a, b) => a.orderIndex - b.orderIndex);
  const refIdx = ordered.findIndex((p) => p.id === refId);
  if (refIdx === -1) return ordered.filter((p) => !p.isBreak).length + 1;
  const insertAt = position === "above" ? refIdx : refIdx + 1;
  return ordered.slice(0, insertAt).filter((p) => !p.isBreak).length + 1;
}

// ── Printable timetables ───────────────────────────────────────────────────────
type PrintPage = {
  section: Section;
  entries: TimetableEntry[];
};

function escapeHtml(s: string): string {
  return s.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c,
  );
}

/**
 * Build a self-contained HTML document (own window) with one A4-landscape page
 * per classroom: tenant logo + name + classroom + cohort, then a weekly grid
 * showing only the subject name in each slot.
 */
function buildTimetablePrintDoc(opts: {
  schoolName: string;
  schoolLogo: string | null;
  periods: TimetablePeriod[];
  pages: PrintPage[];
}): string {
  const { schoolName, schoolLogo, periods, pages } = opts;
  const ordered = [...periods].sort((a, b) => a.orderIndex - b.orderIndex);
  const generated = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const body = pages
    .map(({ section, entries }) => {
      const byCell = new Map<string, TimetableEntry>();
      for (const e of entries) byCell.set(`${e.dayOfWeek}|${e.periodId}`, e);

      const gradeName =
        section.gradeName ??
        (section as unknown as { grade?: { name?: string } }).grade?.name ??
        "";
      const classroom = `${gradeName} ${section.name}`.trim();
      const cohort = section.promotion?.name ?? "";

      const rows = ordered
        .map((p) => {
          const pcol = `<th class="pcol">${escapeHtml(p.label)}<span>${p.startTime}&ndash;${p.endTime}</span></th>`;
          if (p.isBreak) {
            return `<tr class="brk">${pcol}<td colspan="${WEEK_DAYS.length}">${escapeHtml(p.label)}</td></tr>`;
          }
          const cells = WEEK_DAYS.map((d) => {
            const e = byCell.get(`${d.value}|${p.id}`);
            return `<td>${e?.subject?.name ? escapeHtml(e.subject.name) : ""}</td>`;
          }).join("");
          return `<tr>${pcol}${cells}</tr>`;
        })
        .join("");

      return `
    <section class="page">
      <header>
        ${schoolLogo ? `<img class="logo" src="${escapeHtml(schoolLogo)}" alt="" />` : ""}
        <div class="meta">
          <h1>${escapeHtml(schoolName)}</h1>
          <p>${escapeHtml(classroom)}${cohort ? ` &middot; ${escapeHtml(cohort)}` : ""}</p>
        </div>
        <div class="doc">Timetable</div>
      </header>
      <table>
        <thead>
          <tr><th class="pcol">Period</th>${WEEK_DAYS.map((d) => `<th>${d.label}</th>`).join("")}</tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <footer>Generated by Atlas &middot; ${generated}</footer>
    </section>`;
    })
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8" />
<title>${escapeHtml(schoolName)} — Timetables</title>
<style>
  /* margin:0 stops the browser printing its own URL / date in the page corners */
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #1A1020; -webkit-print-color-adjust: exact; print-color-adjust: exact;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
  .page { page-break-after: always; padding: 12mm; }
  .page:last-child { page-break-after: auto; }
  header { display: flex; align-items: center; gap: 14px;
    border-bottom: 2px solid #1A1020; padding-bottom: 10px; margin-bottom: 14px; }
  header .logo { height: 46px; width: auto; max-width: 160px; object-fit: contain; }
  header .meta { flex: 1; min-width: 0; }
  header h1 { margin: 0; font-size: 18px; }
  header .meta p { margin: 3px 0 0; font-size: 12px; color: #555; }
  header .doc { font-size: 11px; font-weight: 700; letter-spacing: .16em;
    text-transform: uppercase; color: #406AAF; white-space: nowrap; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th, td { border: 1px solid #C9C9CF; padding: 7px 6px; font-size: 11px; text-align: center; }
  thead th { background: #EEF4FB; font-size: 10px; text-transform: uppercase; letter-spacing: .06em; }
  th.pcol { width: 110px; background: #F6F7F9; font-size: 10px; line-height: 1.3; font-weight: 700; }
  th.pcol span { display: block; font-weight: 400; color: #777; font-size: 9px; }
  tbody td:not(.pcol) { font-weight: 600; }
  tr.brk td { background: #FCF3D8; color: #7E5B00; font-weight: 700;
    text-transform: uppercase; letter-spacing: .08em; font-size: 10px; }
  footer { margin-top: 10px; font-size: 9px; color: #999; text-align: right; }
</style></head>
<body>${body}</body></html>`;
}

/**
 * Print via a hidden same-page iframe (no `window.open`, so no "about:blank"
 * window and no pop-up blocker). The iframe is removed once printing is done.
 */
function openPrintWindow(html: string): boolean {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;left:-9999px;top:0;width:1px;height:1px;border:0;opacity:0;";
  iframe.srcdoc = html;

  const remove = () => {
    window.setTimeout(() => iframe.remove(), 1000);
  };

  iframe.onload = () => {
    const win = iframe.contentWindow;
    if (!win) {
      remove();
      return;
    }
    win.onafterprint = remove;
    window.setTimeout(() => {
      win.focus();
      win.print();
    }, 350);
  };

  document.body.appendChild(iframe);
  return true;
}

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
  const { user } = useAuth();
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [periods, setPeriods] = useState<TimetablePeriod[]>([]);
  const [printing, setPrinting] = useState(false);

  const [selectedGradeId, setSelectedGradeId] = useState<string>("");
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");

  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [entriesLoading, setEntriesLoading] = useState(false);

  // Period editor
  const [showPeriods, setShowPeriods] = useState(false);
  const [periodBusy, setPeriodBusy] = useState(false);
  const [editPeriodId, setEditPeriodId] = useState<string | null>(null);
  const [periodDraft, setPeriodDraft] = useState({ label: "", startTime: "", endTime: "", isBreak: false });
  const [periodError, setPeriodError] = useState<string | null>(null);
  const [insertTarget, setInsertTarget] = useState<{
    refId: string;
    position: "above" | "below";
  } | null>(null);
  const [insertDraft, setInsertDraft] = useState({ label: "", durationMin: 40, isBreak: false });

  // Cell editor
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [editing, setEditing] = useState<{ periodId: string; day: DayOfWeek } | null>(null);
  const [draft, setDraft] = useState<{ subjectId: string; teacherId: string; room: string }>({
    subjectId: "",
    teacherId: "",
    room: "",
  });
  const [cellBusy, setCellBusy] = useState(false);
  const [cellError, setCellError] = useState<string | null>(null);


  // ── Initial load ────────────────────────────────────────────────────────────
  useEffect(() => {
    Promise.allSettled([getGrades(), getPeriods(), getTeachers({ limit: 200 })])
      .then(([gradesRes, periodsRes, teachersRes]) => {
        if (gradesRes.status === "fulfilled")
          setGrades(gradesRes.value.items ?? gradesRes.value.data ?? []);
        if (periodsRes.status === "fulfilled") setPeriods(periodsRes.value);
        if (teachersRes.status === "fulfilled")
          setTeachers(teachersRes.value.items ?? []);
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedGradeId) {
      setSections([]);
      setSubjects([]);
      return;
    }
    getSections(selectedGradeId)
      .then((res) => {
        const items = res.items ?? [];
        setSections(items);
        if (items.length === 1) setSelectedSectionId(items[0].id);
      })
      .catch(() => setSections([]));
    getSubjects(selectedGradeId)
      .then(setSubjects)
      .catch(() => setSubjects([]));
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

  // ── Print ───────────────────────────────────────────────────────────────────
  function launchPrint(pages: PrintPage[]) {
    if (pages.length === 0) {
      window.alert("No timetables to print yet — add lessons to a classroom first.");
      return;
    }
    const ok = openPrintWindow(
      buildTimetablePrintDoc({
        schoolName: user?.schoolName ?? "School",
        schoolLogo: user?.schoolLogo ?? null,
        periods,
        pages,
      }),
    );
    if (!ok) window.alert("Allow pop-ups for this site to print the timetable.");
  }

  function printSelected() {
    if (!selectedSection) return;
    launchPrint([{ section: selectedSection, entries }]);
  }

  async function printAll() {
    if (grades.length === 0) return;
    setPrinting(true);
    try {
      const perGrade = await Promise.all(
        grades.map((g) => getSections(g.id).catch(() => ({ items: [] as Section[] }))),
      );
      const allSections = perGrade.flatMap((r) => r.items ?? []);
      const entryLists = await Promise.all(
        allSections.map((s) =>
          getEntries({ sectionId: s.id }).catch(() => [] as TimetableEntry[]),
        ),
      );
      const pages: PrintPage[] = allSections
        .map((section, i) => ({ section, entries: entryLists[i] }))
        .filter((p) => p.entries.length > 0);
      launchPrint(pages);
    } finally {
      setPrinting(false);
    }
  }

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

  function openInsert(ref: TimetablePeriod, position: "above" | "below") {
    setEditPeriodId(null);
    setPeriodError(null);
    setInsertTarget({ refId: ref.id, position });
    setInsertDraft({
      label: "",
      durationMin: Math.max(5, toMin(ref.endTime) - toMin(ref.startTime)),
      isBreak: false,
    });
  }

  async function insertPeriod() {
    if (!insertTarget) return;
    const label = insertDraft.label.trim();
    if (insertDraft.isBreak && !label) {
      setPeriodError("Give the break a name.");
      return;
    }
    const built = buildInsertedList(periods, insertTarget.refId, insertTarget.position, {
      label: insertDraft.isBreak ? label : "",
      durationMin: insertDraft.durationMin,
      isBreak: insertDraft.isBreak,
    });
    if (!built) return;

    const newRow = built.find((p) => p.__new);
    if (!newRow) return;
    // Existing rows that moved (orderIndex / time / auto-renumbered label) —
    // patch highest orderIndex first so each target slot is free when we write it.
    const shifted = built
      .filter((p) => !p.__new)
      .filter((p) => {
        const orig = periods.find((o) => o.id === p.id);
        return (
          !orig ||
          orig.orderIndex !== p.orderIndex ||
          orig.startTime !== p.startTime ||
          orig.endTime !== p.endTime ||
          orig.label !== p.label
        );
      })
      .sort((a, b) => b.orderIndex - a.orderIndex);

    setPeriodBusy(true);
    setPeriodError(null);
    try {
      for (const s of shifted) {
        await updatePeriod(s.id, {
          label: s.label,
          orderIndex: s.orderIndex,
          startTime: s.startTime,
          endTime: s.endTime,
        });
      }
      const created = await createPeriod({
        label: newRow.label,
        startTime: newRow.startTime,
        endTime: newRow.endTime,
        isBreak: newRow.isBreak,
        orderIndex: newRow.orderIndex,
      });
      setPeriods(
        built
          .map((p) => (p.__new ? created : p))
          .sort((a, b) => a.orderIndex - b.orderIndex),
      );
      setInsertTarget(null);
      reloadEntries(selectedSectionId);
    } catch (err) {
      setPeriodError(err instanceof Error ? err.message : "Failed to add the period.");
      getPeriods().then(setPeriods).catch(() => {});
    } finally {
      setPeriodBusy(false);
    }
  }

  const renderInsertForm = () => (
    <div className="rounded-lg border border-[#427AB5]/40 bg-[#EEF4FB] px-3 py-2.5">
      <p className="mb-2 body-font text-[11px] font-semibold text-[#406AAF]">
        New period {insertTarget?.position === "above" ? "above" : "below"} ·{" "}
        {periods.find((p) => p.id === insertTarget?.refId)?.label}
      </p>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto]">
        {insertDraft.isBreak ? (
          <input
            autoFocus
            value={insertDraft.label}
            onChange={(e) => setInsertDraft((d) => ({ ...d, label: e.target.value }))}
            placeholder="Break name (e.g. Lunch)"
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
          />
        ) : (
          <div className="flex items-center rounded-lg border border-dashed border-zinc-300 bg-white/60 px-3 py-2 body-font text-xs text-zinc-500">
            Auto-named{" "}
            <span className="ml-1 font-semibold text-[#1A1020]">
              Period{" "}
              {insertTarget
                ? autoNumberAt(periods, insertTarget.refId, insertTarget.position)
                : ""}
            </span>
          </div>
        )}
        <label className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-2 body-font text-xs text-zinc-600">
          <input
            type="number"
            min={5}
            max={240}
            step={5}
            value={insertDraft.durationMin}
            onChange={(e) =>
              setInsertDraft((d) => ({
                ...d,
                durationMin: Math.max(
                  5,
                  Math.min(240, parseInt(e.target.value) || d.durationMin),
                ),
              }))
            }
            className="w-12 bg-transparent outline-none"
          />
          min
        </label>
        <label className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-600">
          <input
            type="checkbox"
            checked={insertDraft.isBreak}
            onChange={(e) =>
              setInsertDraft((d) => ({ ...d, isBreak: e.target.checked }))
            }
            className="h-4 w-4 accent-[#406AAF]"
          />
          Break
        </label>
        <button
          onClick={insertPeriod}
          disabled={periodBusy || (insertDraft.isBreak && !insertDraft.label.trim())}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-50"
        >
          <Plus size={12} /> {periodBusy ? "Adding…" : "Add"}
        </button>
        <button
          onClick={() => {
            setInsertTarget(null);
            setPeriodError(null);
          }}
          disabled={periodBusy}
          className="inline-flex items-center rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
      <p className="mt-1.5 body-font text-[10px] text-zinc-400">
        Starts at{" "}
        {insertTarget?.position === "above"
          ? "this slot's start time"
          : "this slot's end time"}
        ; later periods slide down to stay contiguous and teaching periods
        renumber automatically.
      </p>
    </div>
  );

  async function removePeriod(id: string) {
    if (!window.confirm("Delete this period? Lessons scheduled in it will be removed.")) return;
    try {
      await deletePeriod(id);
      const remaining = periods.filter((p) => p.id !== id);
      const renumbered = renumberPeriods(remaining);
      for (const r of renumbered) {
        const orig = remaining.find((o) => o.id === r.id);
        if (orig && orig.label !== r.label) {
          await updatePeriod(r.id, { label: r.label });
        }
      }
      setPeriods(renumbered.sort((a, b) => a.orderIndex - b.orderIndex));
      reloadEntries(selectedSectionId);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete period.");
    }
  }

  function startEditPeriod(p: TimetablePeriod) {
    setEditPeriodId(p.id);
    setPeriodError(null);
    setPeriodDraft({
      label: p.label,
      startTime: p.startTime,
      endTime: p.endTime,
      isBreak: p.isBreak,
    });
  }

  async function saveEditPeriod() {
    if (!editPeriodId) return;
    const label = periodDraft.label.trim();
    if (periodDraft.isBreak && !label) {
      setPeriodError("Give the break a name.");
      return;
    }
    if (toMin(periodDraft.startTime) >= toMin(periodDraft.endTime)) {
      setPeriodError("Start time must be earlier than end time.");
      return;
    }

    const next = {
      label: periodDraft.isBreak ? label : "Period",
      startTime: periodDraft.startTime,
      endTime: periodDraft.endTime,
      isBreak: periodDraft.isBreak,
    };
    // Renumber teaching periods after applying the edit (a break toggle can
    // shift every following "Period N").
    const cascaded = renumberPeriods(cascadePeriodEdit(periods, editPeriodId, next));
    // Only PATCH rows that actually changed.
    const changed = cascaded.filter((c) => {
      const orig = periods.find((p) => p.id === c.id);
      return (
        !orig ||
        orig.label !== c.label ||
        orig.startTime !== c.startTime ||
        orig.endTime !== c.endTime ||
        orig.isBreak !== c.isBreak
      );
    });

    setPeriodBusy(true);
    setPeriodError(null);
    try {
      for (const c of changed) {
        await updatePeriod(c.id, {
          label: c.label,
          startTime: c.startTime,
          endTime: c.endTime,
          isBreak: c.isBreak,
        });
      }
      setPeriods(cascaded.sort((a, b) => a.orderIndex - b.orderIndex));
      setEditPeriodId(null);
    } catch (err) {
      setPeriodError(
        err instanceof Error ? err.message : "Failed to update the period.",
      );
      // Re-sync from the server so the UI reflects what actually persisted.
      getPeriods().then(setPeriods).catch(() => {});
    } finally {
      setPeriodBusy(false);
    }
  }

  // ── Cell (lesson) handlers ──────────────────────────────────────────────────
  function openCell(periodId: string, day: DayOfWeek) {
    if (!selectedSectionId) return;
    const existing = entryByCell.get(`${day}|${periodId}`);
    setEditing({ periodId, day });
    setCellError(null);
    setDraft({
      subjectId: existing?.subjectId ?? "",
      teacherId: existing?.teacherId ?? "",
      room: existing?.room ?? "",
    });
  }

  async function saveCell() {
    if (!editing || !selectedSectionId) return;
    if (!draft.subjectId && !draft.teacherId) {
      setCellError("Pick a subject or a teacher for this slot.");
      return;
    }
    setCellBusy(true);
    setCellError(null);
    const existing = entryByCell.get(`${editing.day}|${editing.periodId}`);
    try {
      if (existing) {
        await updateEntry(existing.id, {
          subjectId: draft.subjectId || null,
          teacherId: draft.teacherId || null,
          room: draft.room || null,
          periodId: editing.periodId,
          dayOfWeek: editing.day,
        });
      } else {
        await createEntry({
          sectionId: selectedSectionId,
          periodId: editing.periodId,
          dayOfWeek: editing.day,
          subjectId: draft.subjectId || undefined,
          teacherId: draft.teacherId || undefined,
          room: draft.room || undefined,
        });
      }
      setEditing(null);
      reloadEntries(selectedSectionId);
    } catch (err) {
      setCellError(err instanceof Error ? err.message : "Failed to save lesson.");
    } finally {
      setCellBusy(false);
    }
  }

  async function clearCell() {
    if (!editing) return;
    const existing = entryByCell.get(`${editing.day}|${editing.periodId}`);
    if (!existing) {
      setEditing(null);
      return;
    }
    setCellBusy(true);
    setCellError(null);
    try {
      await deleteEntry(existing.id);
      setEditing(null);
      reloadEntries(selectedSectionId);
    } catch (err) {
      setCellError(err instanceof Error ? err.message : "Failed to clear slot.");
    } finally {
      setCellBusy(false);
    }
  }


  const hasPeriods = periods.length > 0;

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Timetable"
        subtitle="Build a classroom's weekly timetable slot by slot — pick a classroom, then click any cell to set its subject, teacher and room. Lessons also show on each teacher's own timetable. Use “Manage Periods” to set the school's daily time slots."
        breadcrumbs={["Academics", "Timetable"]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {selectedSection && (
              <button
                onClick={printSelected}
                disabled={printing || entries.length === 0}
                title={
                  entries.length === 0
                    ? "This classroom has no lessons yet"
                    : "Print this classroom's timetable"
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
              >
                <Printer size={13} /> Print
              </button>
            )}
            <button
              onClick={printAll}
              disabled={printing || isLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
            >
              <Printer size={13} /> {printing ? "Preparing…" : "Print all"}
            </button>
            <button
              onClick={() => setShowPeriods((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 body-font text-xs font-semibold transition-colors ${
                showPeriods
                  ? "border-[#427AB5] bg-[#EEF4FB] text-[#1A1020]"
                  : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              {showPeriods ? <X size={13} /> : <Settings2 size={13} />}{" "}
              {showPeriods ? "Close" : "Manage Periods"}
            </button>
          </div>
        }
      />

      {/* ── Period editor ───────────────────────────────────────────────────────── */}
      {showPeriods && (
        <SketchCard className="rounded-xl border border-zinc-200/70 bg-white">
          <div className="mb-1 flex items-center gap-2">
            <Clock3 size={15} className="text-[#406AAF]" />
            <h3 className="atlas-font text-sm font-black text-[#1A1020]">Time Periods</h3>
            <span className="body-font text-[11px] text-zinc-400">· customizable for your school</span>
          </div>
          <p className="mb-3 body-font text-[11px] text-zinc-400">
            Edit a period&apos;s times and the later slots shift to keep the day contiguous.
          </p>
          {periodError && (
            <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 body-font text-xs font-semibold text-rose-700">
              {periodError}
            </p>
          )}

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
              {periods.map((p) => {
                const above =
                  insertTarget?.refId === p.id && insertTarget.position === "above";
                const below =
                  insertTarget?.refId === p.id && insertTarget.position === "below";
                return (
                  <div key={p.id} className="space-y-1.5">
                    {above && renderInsertForm()}

                    {editPeriodId === p.id ? (
                      <div className="rounded-lg border border-[#427AB5]/40 bg-[#EEF4FB] px-3 py-2.5">
                        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto_auto]">
                          {periodDraft.isBreak ? (
                            <input
                              value={periodDraft.label}
                              onChange={(e) =>
                                setPeriodDraft((d) => ({ ...d, label: e.target.value }))
                              }
                              placeholder="Break name (e.g. Lunch)"
                              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                            />
                          ) : (
                            <div className="flex items-center rounded-lg border border-dashed border-zinc-300 bg-white/60 px-3 py-2 body-font text-xs text-zinc-500">
                              Auto-numbered
                            </div>
                          )}
                          <input
                            type="time"
                            value={periodDraft.startTime}
                            onChange={(e) =>
                              setPeriodDraft((d) => ({ ...d, startTime: e.target.value }))
                            }
                            className="rounded-lg border border-zinc-200 bg-white px-2 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                          />
                          <input
                            type="time"
                            value={periodDraft.endTime}
                            onChange={(e) =>
                              setPeriodDraft((d) => ({ ...d, endTime: e.target.value }))
                            }
                            className="rounded-lg border border-zinc-200 bg-white px-2 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                          />
                          <label className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-600">
                            <input
                              type="checkbox"
                              checked={periodDraft.isBreak}
                              onChange={(e) =>
                                setPeriodDraft((d) => ({ ...d, isBreak: e.target.checked }))
                              }
                              className="h-4 w-4 accent-[#406AAF]"
                            />
                            Break
                          </label>
                          <button
                            onClick={saveEditPeriod}
                            disabled={periodBusy}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-50"
                          >
                            <Check size={12} /> {periodBusy ? "Saving…" : "Save"}
                          </button>
                          <button
                            onClick={() => {
                              setEditPeriodId(null);
                              setPeriodError(null);
                            }}
                            disabled={periodBusy}
                            className="inline-flex items-center rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="group relative">
                        <button
                          type="button"
                          onClick={() => openInsert(p, "above")}
                          title="Add a period above"
                          className="absolute -top-2 left-3 z-10 hidden h-4 w-4 items-center justify-center rounded-full border border-[#427AB5] bg-white text-[#427AB5] shadow-sm group-hover:flex hover:bg-[#427AB5] hover:text-white"
                        >
                          <Plus size={10} />
                        </button>

                        <div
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
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => startEditPeriod(p)}
                              title="Edit period"
                              className="text-zinc-300 hover:text-[#427AB5]"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              onClick={() => removePeriod(p.id)}
                              title="Delete period"
                              className="text-zinc-300 hover:text-rose-500"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openInsert(p, "below")}
                          title="Add a period below"
                          className="absolute -bottom-2 left-3 z-10 hidden h-4 w-4 items-center justify-center rounded-full border border-[#427AB5] bg-white text-[#427AB5] shadow-sm group-hover:flex hover:bg-[#427AB5] hover:text-white"
                        >
                          <Plus size={10} />
                        </button>
                      </div>
                    )}

                    {below && renderInsertForm()}
                  </div>
                );
              })}
            </div>
          )}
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
                            <button
                              onClick={() => openCell(period.id, d.value)}
                              className={`w-full rounded-lg px-2.5 py-2 text-left transition-colors ${
                                entry
                                  ? "border border-[#CFE1F7] bg-[#EEF4FB] hover:bg-[#E3EEFB]"
                                  : "border border-dashed border-zinc-200 text-zinc-400 hover:border-zinc-300 hover:bg-zinc-50"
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
          {entriesLoading && (
            <p className="border-t border-zinc-100 px-4 py-2 body-font text-[11px] text-zinc-400">
              Updating…
            </p>
          )}
        </SketchCard>
      )}

      {/* ── Slot editor ───────────────────────────────────────────────────────── */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-200/70 bg-white p-5 shadow-xl">
            <div className="mb-1 flex items-center justify-between">
              <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                {WEEK_DAYS.find((d) => d.value === editing.day)?.label} ·{" "}
                {periods.find((p) => p.id === editing.periodId)?.label}
              </h3>
              <button
                onClick={() => setEditing(null)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                <X size={15} />
              </button>
            </div>
            <p className="mb-3 body-font text-[11px] text-zinc-400">
              {grades.find((g) => g.id === selectedGradeId)?.name ?? ""}{" "}
              {selectedSection?.name ?? ""}
            </p>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Subject</span>
                <select
                  value={draft.subjectId}
                  onChange={(e) => setDraft((d) => ({ ...d, subjectId: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                >
                  <option value="">— Select subject —</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Teacher</span>
                <select
                  value={draft.teacherId}
                  onChange={(e) => setDraft((d) => ({ ...d, teacherId: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                >
                  <option value="">— No teacher —</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.firstName} {t.lastName}
                    </option>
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
                disabled={
                  cellBusy || !entryByCell.get(`${editing.day}|${editing.periodId}`)
                }
                className="rounded-lg border border-rose-200 px-3 py-2 body-font text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-40"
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
                  disabled={cellBusy}
                  className="rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
                >
                  {cellBusy ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
