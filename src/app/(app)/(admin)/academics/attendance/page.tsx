"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  Download,
  Printer,
  Settings2,
  UserCheck2,
  X,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import GradeLevelPills from "@/components/admin/academics/shared/GradeLevelPills";
import SketchCard from "@/components/admin/common/SketchCard";
import { api } from "@/lib/api";
import {
  getGrades,
  getSections,
  type Grade,
  type Section,
} from "@/lib/classrooms";

// ─── Types ────────────────────────────────────────────────────────────────────

type AttendanceStatus = "Present" | "Absent" | "Late" | "Excused";

type ApiAttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

const TO_API_STATUS: Record<AttendanceStatus, ApiAttendanceStatus> = {
  Present: "PRESENT",
  Absent: "ABSENT",
  Late: "LATE",
  Excused: "EXCUSED",
};

const FROM_API_STATUS: Record<ApiAttendanceStatus, AttendanceStatus> = {
  PRESENT: "Present",
  ABSENT: "Absent",
  LATE: "Late",
  EXCUSED: "Excused",
};

type AttendanceStudent = {
  studentId: string;   // UUID — used for API calls
  displayId: string;   // e.g. "ST001" — shown in table
  studentName: string;
  status?: ApiAttendanceStatus;
  notes?: string;
};

type DraftEntry = { status: AttendanceStatus | null; notes: string };

type RangeSummaryEntry = {
  studentId: string;
  studentName: string;
  present: number;
  total: number;
  pct: number;
};

type AttendanceSchedule = {
  timezone: string;
  startTime: string | null;
  endTime: string | null;
  schoolDays: number[];
  configured: boolean;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_CONFIG: {
  value: AttendanceStatus;
  short: string;
  classes: string;
  activeClasses: string;
}[] = [
  {
    value: "Present",
    short: "P",
    classes:
      "border-zinc-200 text-zinc-500 hover:border-emerald-300 hover:text-emerald-700",
    activeClasses: "border-emerald-500 bg-emerald-500 text-white",
  },
  {
    value: "Absent",
    short: "A",
    classes:
      "border-zinc-200 text-zinc-500 hover:border-rose-300 hover:text-rose-700",
    activeClasses: "border-rose-500 bg-rose-500 text-white",
  },
  {
    value: "Late",
    short: "L",
    classes:
      "border-zinc-200 text-zinc-500 hover:border-amber-300 hover:text-amber-700",
    activeClasses: "border-amber-500 bg-amber-500 text-white",
  },
  {
    value: "Excused",
    short: "E",
    classes:
      "border-zinc-200 text-zinc-500 hover:border-indigo-300 hover:text-indigo-700",
    activeClasses: "border-indigo-500 bg-indigo-500 text-white",
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function todayInTimeZone(timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function formatDateLabel(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}


// ─── Sub-components ──────────────────────────────────────────────────────────

function CircularProgress({ pct }: { pct: number }) {
  const r = 11;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  const color = pct >= 80 ? "#059669" : pct >= 60 ? "#d97706" : "#e11d48";
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" className="shrink-0">
      <circle
        cx="15"
        cy="15"
        r={r}
        fill="none"
        stroke="#e4e4e7"
        strokeWidth="3"
      />
      <circle
        cx="15"
        cy="15"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        transform="rotate(-90 15 15)"
      />
    </svg>
  );
}

function PillButton({
  label,
  sublabel,
  active,
  onClick,
}: {
  label: string;
  sublabel?: string;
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
      {sublabel && (
        <span
          className={`text-[10px] font-normal mt-0.5 ${active ? "text-zinc-300" : "text-zinc-400"}`}
        >
          {sublabel}
        </span>
      )}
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

// ─── Page ────────────────────────────────────────────────────────────────────

export default function AcademicsAttendancePage() {
  // ── Selector state ────────────────────────────────────────────────────────
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [isLoadingTree, setIsLoadingTree] = useState(true);

  const [selectedGradeId, setSelectedGradeId] = useState<string | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");

  // ── Date state ────────────────────────────────────────────────────────────
  const [dateMode, setDateMode] = useState<"single" | "range">("single");
  const [singleDate, setSingleDate] = useState(todayIso());
  const [rangeStart, setRangeStart] = useState(todayIso());
  const [rangeEnd, setRangeEnd] = useState(todayIso());

  // ── Attendance data ───────────────────────────────────────────────────────
  const [roster, setRoster] = useState<AttendanceStudent[]>([]);
  const [isLoadingRoster, setIsLoadingRoster] = useState(false);
  const [draft, setDraft] = useState<Record<string, DraftEntry>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [attendanceRefreshTick, setAttendanceRefreshTick] = useState(0);
  const [isDraftDirty, setIsDraftDirty] = useState(false);

  // ── Range summary ─────────────────────────────────────────────────────────
  const [rangeSummary, setRangeSummary] = useState<RangeSummaryEntry[]>([]);
  const [isLoadingRange, setIsLoadingRange] = useState(false);

  // ── Load grades on mount ──────────────────────────────────────────────────
  useEffect(() => {
    const initialDate = todayIso();
    api
      .get<AttendanceSchedule>("/attendance/settings")
      .then((res) => {
        const schedule = res.data;
        const tenantToday = todayInTimeZone(schedule.timezone);
        setSingleDate((current) =>
          current === initialDate ? tenantToday : current,
        );
        setRangeStart((current) =>
          current === initialDate ? tenantToday : current,
        );
        setRangeEnd((current) =>
          current === initialDate ? tenantToday : current,
        );
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    getGrades()
      .then((res) => setGrades(res.items ?? []))
      .catch(() => setGrades([]))
      .finally(() => setIsLoadingTree(false));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(
      () => setAttendanceRefreshTick((value) => value + 1),
      60_000,
    );
    return () => window.clearInterval(timer);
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

  // ── Load roster for single date ───────────────────────────────────────────
  useEffect(() => {
    if (!selectedSectionId || dateMode !== "single" || isDraftDirty) return;
    setIsLoadingRoster(true);
    setSaveMsg("");
    api
      .get<any>("/attendance/students", {
        sectionId: selectedSectionId,
        date: singleDate,
      })
      .then((res) => {
        const groups: any[] = (res as unknown as { data: any[] }).data ?? [];
        const data: AttendanceStudent[] = groups.flatMap((group: any) =>
          (group.students ?? []).map((s: any) => ({
            studentId: s.id,
            displayId: s.studentId ?? s.id,
            studentName: `${s.firstName} ${s.lastName}`,
            status: s.attendance?.status ?? undefined,
            notes: s.attendance?.notes ?? "",
          }))
        );
        setRoster(data);
        const next: Record<string, DraftEntry> = {};
        for (const s of data) {
          next[s.studentId] = {
            status: s.status ? FROM_API_STATUS[s.status] : null,
            notes: s.notes ?? "",
          };
        }
        setDraft(next);
        setIsDraftDirty(false);
      })
      .catch(() => {
        setRoster([]);
        setDraft({});
      })
      .finally(() => setIsLoadingRoster(false));
  }, [
    selectedSectionId,
    singleDate,
    dateMode,
    attendanceRefreshTick,
    isDraftDirty,
  ]);

  // ── Load range summary ────────────────────────────────────────────────────
  // Uses the purpose-built analytics endpoint with an explicit custom range,
  // which counts present/late over the marked days (not every calendar day).
  useEffect(() => {
    if (!selectedSectionId || dateMode !== "range") return;
    if (!rangeStart || !rangeEnd || rangeStart > rangeEnd) {
      setRangeSummary([]);
      return;
    }
    setIsLoadingRange(true);

    api.get<any>("/attendance/analytics/students", {
        sectionId: selectedSectionId,
        period: "custom",
        startDate: rangeStart,
        endDate: rangeEnd,
      })
      .then((res) => {
        const raw = (res as unknown as { data: any }).data;
        const list: any[] = Array.isArray(raw)
          ? raw
          : (raw?.data ?? raw?.students ?? []);
        const summary: RangeSummaryEntry[] = list.map((s: any) => {
          const total = s.totalDays ?? 0;
          const present = s.presentDays ?? 0;
          const pct =
            s.attendanceRate ??
            (total > 0 ? Math.round((present / total) * 100) : 0);
          return {
            studentId: s.studentDbId ?? s.studentId ?? s.id,
            studentName:
              s.firstName || s.lastName
                ? `${s.firstName ?? ""} ${s.lastName ?? ""}`.trim()
                : (s.studentName ?? s.name ?? "—"),
            present,
            total,
            pct,
          };
        });
        setRangeSummary(summary);
      })
      .catch(() => setRangeSummary([]))
      .finally(() => setIsLoadingRange(false));
  }, [selectedSectionId, dateMode, rangeStart, rangeEnd]);

  // ── Helpers ───────────────────────────────────────────────────────────────

  function handleGradeSelect(grade: Grade) {
    if (selectedGradeId === grade.id) return;
    setSelectedGradeId(grade.id);
    setSelectedSectionId("");
    setSections([]);
  }

  function clearSelection() {
    setSelectedGradeId(null);
    setSelectedSectionId("");
    setSections([]);
  }

  function setStatus(studentId: string, status: AttendanceStatus) {
    setIsDraftDirty(true);
    setDraft((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], status },
    }));
  }

  function setNotes(studentId: string, notes: string) {
    setIsDraftDirty(true);
    setDraft((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], notes },
    }));
  }

  async function saveAttendance() {
    const records = roster
      .map((s) => {
        const entry = draft[s.studentId];
        if (!entry?.status) return null;
        return {
          studentId: s.studentId,
          status: TO_API_STATUS[entry.status],
          date: singleDate,
          remarks: entry.notes || undefined,
        };
      })
      .filter(Boolean);

    if (records.length === 0) {
      setSaveMsg("Mark at least one student before saving.");
      return;
    }
    setIsSaving(true);
    setSaveMsg("");
    try {
      await api.post("/attendance/mark-bulk", { records });
      setIsDraftDirty(false);
      setSaveMsg("Attendance saved successfully.");
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setIsSaving(false);
    }
  }

  // ── Derived data ──────────────────────────────────────────────────────────

  const selectedSection =
    sections.find((s) => s.id === selectedSectionId) ??
    (roster.length > 0
      ? ({ id: selectedSectionId, name: selectedSectionId } as Section)
      : null);

  const selectedGrade = grades.find((g) => g.id === selectedGradeId);

  const singleSummary = useMemo(() => {
    const entries = Object.values(draft);
    const marked = entries.filter((e) => e.status !== null);
    return {
      total: roster.length,
      marked: marked.length,
      pending: entries.filter((entry) => entry.status === null).length,
      present: marked.filter((e) => e.status === "Present").length,
      absent: marked.filter((e) => e.status === "Absent").length,
      late: marked.filter((e) => e.status === "Late").length,
      excused: marked.filter((e) => e.status === "Excused").length,
    };
  }, [draft, roster.length]);

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Attendance"
        subtitle="School-level classroom attendance records."
        breadcrumbs={["Academics", "Attendance"]}
        actions={
          <>
            <button
              onClick={saveAttendance}
              disabled={isSaving || !selectedSectionId || dateMode !== "single"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
            >
              <UserCheck2 size={13} />
              {isSaving ? "Saving..." : "Save Attendance"}
            </button>
            <Link
              href="/academics/settings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              <Settings2 size={13} /> School Settings
            </Link>
            <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
              <Download size={13} /> Export
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
              <Printer size={13} /> Print
            </button>
          </>
        }
      />

      {saveMsg && (
        <div
          className={`rounded-xl border px-4 py-3 body-font text-xs font-semibold ${saveMsg.includes("successfully") ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800"}`}
        >
          {saveMsg}
        </div>
      )}

      {/* ── Classroom selector ────────────────────────────────────────── */}
      <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
        <div className="flex items-center justify-between mb-4">
          <p className="body-font text-xs font-semibold text-zinc-500 uppercase tracking-wide">
            Select Classroom
          </p>
          {selectedGradeId && (
            <button
              onClick={clearSelection}
              className="inline-flex items-center gap-1 body-font text-xs text-zinc-400 hover:text-zinc-600"
            >
              <X size={11} /> Clear
            </button>
          )}
        </div>

        {isLoadingTree ? (
          <p className="body-font text-xs text-zinc-400">Loading...</p>
        ) : (
          <div className="space-y-3">
            {grades.length > 0 && (
              <GradeLevelPills
                grades={grades}
                value={selectedGradeId ?? ""}
                onChange={(id) => {
                  const g = grades.find((x) => x.id === id);
                  if (g) handleGradeSelect(g);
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

            {selectedSectionId && (
              <div className="mt-1 flex items-center gap-2 rounded-xl bg-zinc-50 border border-zinc-100 px-3 py-2">
                <span className="body-font text-xs text-zinc-500">
                  Viewing:
                </span>
                <span className="body-font text-xs font-semibold text-[#1A1020]">
                  {selectedGrade?.name ?? ""}{selectedSection?.name ?? selectedSectionId}
                </span>
              </div>
            )}
          </div>
        )}
      </SketchCard>

      {/* ── Date filter ──────────────────────────────────────────────── */}
      <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex flex-col">
            <label className="body-font text-xs text-zinc-500">View</label>
            <div className="mt-1 inline-flex rounded-xl border border-zinc-200 overflow-hidden">
              {(["single", "range"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setDateMode(mode)}
                  className={`px-3 py-2 body-font text-sm font-semibold transition-colors ${
                    dateMode === mode
                      ? "bg-[#427AB5] text-white"
                      : "bg-white text-zinc-500 hover:bg-zinc-50"
                  }`}
                >
                  {mode === "single" ? "Single date" : "Date range"}
                </button>
              ))}
            </div>
          </div>

          {dateMode === "single" ? (
            <div>
              <label className="body-font text-xs text-zinc-500">Date</label>
              <input
                type="date"
                value={singleDate}
                onChange={(e) => setSingleDate(e.target.value)}
                className="mt-1 block rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="body-font text-xs text-zinc-500">From</label>
                <input
                  type="date"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className="mt-1 block rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
                />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">To</label>
                <input
                  type="date"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="mt-1 block rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
                />
              </div>
            </>
          )}
        </div>
      </SketchCard>

      {/* ── No classroom selected ────────────────────────────────────── */}
      {!selectedSectionId ? (
        <SketchCard className="rounded-xl bg-white border border-zinc-200/70 p-10">
          <div className="flex flex-col items-center justify-center text-center">
            <CalendarDays size={20} className="text-zinc-400" />
            <p className="mt-2 text-sm font-semibold text-zinc-700">
              No classroom selected
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {!selectedGradeId
                ? "Choose a grade above to get started."
                : "Choose a class to view attendance."}
            </p>
          </div>
        </SketchCard>
      ) : isLoadingRoster && dateMode === "single" ? (
        <SketchCard className="rounded-xl bg-white border border-zinc-200/70 p-10">
          <div className="flex flex-col items-center justify-center text-center">
            <p className="text-sm text-zinc-400">Loading...</p>
          </div>
        </SketchCard>
      ) : dateMode === "single" && roster.length === 0 ? (
        <SketchCard className="rounded-xl bg-white border border-zinc-200/70 p-10">
          <div className="flex flex-col items-center justify-center text-center">
            <CalendarDays size={20} className="text-zinc-400" />
            <p className="mt-2 text-sm font-semibold text-zinc-700">
              No students enrolled
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              This classroom has no student roster yet.
            </p>
          </div>
        </SketchCard>
      ) : dateMode === "single" ? (
        /* ── Single date: take attendance ─────────────────────────────── */
        <div className="space-y-4">
          <section className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <SketchCard className="rounded-xl bg-white p-4">
              <p className="body-font text-xs text-zinc-400">Students</p>
              <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
                {singleSummary.total}
              </p>
            </SketchCard>
            <SketchCard className="rounded-xl bg-white p-4">
              <p className="body-font text-xs text-zinc-400">Present</p>
              <p className="atlas-font mt-1 text-2xl font-black text-emerald-700">
                {singleSummary.present}
              </p>
            </SketchCard>
            <SketchCard className="rounded-xl bg-white p-4">
              <p className="body-font text-xs text-zinc-400">Absent</p>
              <p className="atlas-font mt-1 text-2xl font-black text-rose-700">
                {singleSummary.absent}
              </p>
            </SketchCard>
            <SketchCard className="rounded-xl bg-white p-4">
              <p className="body-font text-xs text-zinc-400">Late</p>
              <p className="atlas-font mt-1 text-2xl font-black text-amber-700">
                {singleSummary.late}
              </p>
            </SketchCard>
            <SketchCard className="rounded-xl bg-white p-4">
              <p className="body-font text-xs text-zinc-400">Excused</p>
              <p className="atlas-font mt-1 text-2xl font-black text-indigo-700">
                {singleSummary.excused}
              </p>
            </SketchCard>
          </section>

          <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50/60 px-3 py-2">
              <span className="body-font text-sm font-semibold text-[#1A1020]">
                {selectedGrade?.name ?? ""}{selectedSection?.name ?? selectedSectionId}
              </span>
              <span className="body-font text-xs text-zinc-500">
                {formatDateLabel(singleDate)}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full body-font text-sm text-left">
                <thead>
                  <tr className="text-zinc-400">
                    <th className="px-4 py-2.5 font-medium w-28">Student ID</th>
                    <th className="px-4 py-2.5 font-medium">Name</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {roster.map((student) => {
                    const entry = draft[student.studentId] ?? {
                      status: null,
                      notes: "",
                    };
                    return (
                      <tr
                        key={student.studentId}
                        className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors"
                      >
                        <td className="px-4 py-3 text-zinc-400 text-xs font-mono">
                          {student.displayId}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#1A1020]">
                          {student.studentName}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {entry.status === null && (
                              <span className="rounded-lg border border-blue-100 bg-blue-50 px-2 py-1 body-font text-[11px] font-semibold text-[#427AB5]">
                                Pending
                              </span>
                            )}
                            <div className="flex gap-1">
                            {STATUS_CONFIG.map(
                              ({ value, short, classes, activeClasses }) => (
                                <button
                                  key={value}
                                  title={value}
                                  onClick={() =>
                                    setStatus(student.studentId, value)
                                  }
                                  className={`w-7 h-7 rounded-lg border text-xs font-bold transition-colors ${
                                    entry.status === value
                                      ? activeClasses
                                      : classes
                                  }`}
                                >
                                  {short}
                                </button>
                              ),
                            )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={entry.notes}
                            onChange={(e) =>
                              setNotes(student.studentId, e.target.value)
                            }
                            placeholder="Add a note…"
                            className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs text-zinc-700 placeholder-zinc-300 outline-none focus:border-zinc-400"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SketchCard>
        </div>
      ) : (
        /* ── Date range: attendance summary ──────────────────────────── */
        <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50/60 px-3 py-2">
            <span className="body-font text-sm font-semibold text-[#1A1020]">
              {selectedGrade?.name ?? ""}{selectedSection?.name ?? selectedSectionId}
            </span>
            <span className="body-font text-xs text-zinc-500">
              {formatDateLabel(rangeStart)} – {formatDateLabel(rangeEnd)}
            </span>
          </div>

          {isLoadingRange ? (
            <p className="body-font text-xs text-zinc-400 py-6 text-center">
              Loading...
            </p>
          ) : rangeSummary.length === 0 ? (
            <p className="body-font text-xs text-zinc-400 py-6 text-center">
              No attendance records found for this range.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full body-font text-sm text-left">
                <thead>
                  <tr className="text-zinc-400">
                    <th className="px-4 py-2.5 font-medium">Name</th>
                    <th className="px-4 py-2.5 font-medium">Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {rangeSummary.map(
                    ({ studentId, studentName, present, total, pct }) => (
                      <tr
                        key={studentId}
                        className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors"
                      >
                        <td className="px-4 py-3 font-semibold text-[#1A1020]">
                          {studentName}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <CircularProgress pct={pct} />
                            <div>
                              <p
                                className={`text-sm font-bold leading-tight ${pct >= 80 ? "text-emerald-700" : pct >= 60 ? "text-amber-700" : "text-rose-700"}`}
                              >
                                {pct}%
                              </p>
                              <p className="text-[11px] text-zinc-400 leading-tight">
                                {present}/{total} days
                              </p>
                            </div>
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${
                                pct >= 80
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : pct >= 60
                                    ? "border-amber-200 bg-amber-50 text-amber-700"
                                    : "border-rose-200 bg-rose-50 text-rose-700"
                              }`}
                            >
                              {pct >= 80
                                ? "Good"
                                : pct >= 60
                                  ? "At risk"
                                  : "Critical"}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </SketchCard>
      )}
    </div>
  );
}
