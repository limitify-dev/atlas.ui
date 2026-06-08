"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  Download,
  Printer,
  UserCheck2,
  X,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import {
  CLASSROOMS,
  type Classroom,
  type EducationLevelName,
} from "@/components/admin/academics/classrooms/mockData";

type AttendanceStatus = "Present" | "Absent" | "Late" | "Excused";

type AttendanceRecord = {
  id: string;
  classroomId: string;
  date: string;
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
  notes?: string;
};

type RosterStudent = { id: string; name: string };
type DraftEntry = { status: AttendanceStatus | null; notes: string };

// ─── Static roster per classroom ────────────────────────────────────────────
const CLASSROOM_ROSTER: Record<string, RosterStudent[]> = {
  "cls-p1-a": [
    { id: "st-p1a-01", name: "Aline Uwase" },
    { id: "st-p1a-02", name: "Eric Ndayisaba" },
    { id: "st-p1a-03", name: "Josiane Mukamana" },
    { id: "st-p1a-04", name: "Innocent Habimana" },
    { id: "st-p1a-05", name: "Clarisse Uwineza" },
  ],
  "cls-p2-a": [
    { id: "st-p2a-01", name: "Gisèle Uwera" },
    { id: "st-p2a-02", name: "Claude Nsengimana" },
    { id: "st-p2a-03", name: "Freddy Nkurunziza" },
    { id: "st-p2a-04", name: "Patience Uwimana" },
  ],
  "cls-s3-a": [
    { id: "st-s3a-01", name: "Yvan Mugabo" },
    { id: "st-s3a-02", name: "Thierry Nzeyimana" },
    { id: "st-s3a-03", name: "Sandrine Umubyeyi" },
    { id: "st-s3a-04", name: "Kevin Nkurunziza" },
  ],
  "cls-s3-b": [
    { id: "st-s3b-01", name: "Olivier Habimana" },
    { id: "st-s3b-02", name: "Marthe Ingabire" },
    { id: "st-s3b-03", name: "Pascal Ndayisenga" },
  ],
  "cls-s4-mcb": [
    { id: "st-s4mcb-01", name: "Diane Ingabire" },
    { id: "st-s4mcb-02", name: "Frank Nzabonimana" },
    { id: "st-s4mcb-03", name: "Cécile Mukamuganga" },
    { id: "st-s4mcb-04", name: "Alexis Nkurikiyimfura" },
  ],
};

// ─── Seed attendance records for demo ────────────────────────────────────────
const attendanceRecords: AttendanceRecord[] = [
  // P1 A — May 14
  {
    id: "r1",
    classroomId: "cls-p1-a",
    date: "2026-05-14",
    studentId: "st-p1a-01",
    studentName: "Aline Uwase",
    status: "Present",
    notes: "On time",
  },
  {
    id: "r2",
    classroomId: "cls-p1-a",
    date: "2026-05-14",
    studentId: "st-p1a-02",
    studentName: "Eric Ndayisaba",
    status: "Late",
    notes: "Arrived after assembly",
  },
  {
    id: "r3",
    classroomId: "cls-p1-a",
    date: "2026-05-14",
    studentId: "st-p1a-03",
    studentName: "Josiane Mukamana",
    status: "Present",
  },
  {
    id: "r4",
    classroomId: "cls-p1-a",
    date: "2026-05-14",
    studentId: "st-p1a-04",
    studentName: "Innocent Habimana",
    status: "Absent",
    notes: "No parent communication",
  },
  {
    id: "r5",
    classroomId: "cls-p1-a",
    date: "2026-05-14",
    studentId: "st-p1a-05",
    studentName: "Clarisse Uwineza",
    status: "Present",
  },
  // P1 A — May 13
  {
    id: "r6",
    classroomId: "cls-p1-a",
    date: "2026-05-13",
    studentId: "st-p1a-01",
    studentName: "Aline Uwase",
    status: "Present",
  },
  {
    id: "r7",
    classroomId: "cls-p1-a",
    date: "2026-05-13",
    studentId: "st-p1a-02",
    studentName: "Eric Ndayisaba",
    status: "Present",
  },
  {
    id: "r8",
    classroomId: "cls-p1-a",
    date: "2026-05-13",
    studentId: "st-p1a-03",
    studentName: "Josiane Mukamana",
    status: "Absent",
    notes: "Sick",
  },
  {
    id: "r9",
    classroomId: "cls-p1-a",
    date: "2026-05-13",
    studentId: "st-p1a-04",
    studentName: "Innocent Habimana",
    status: "Present",
  },
  {
    id: "r10",
    classroomId: "cls-p1-a",
    date: "2026-05-13",
    studentId: "st-p1a-05",
    studentName: "Clarisse Uwineza",
    status: "Excused",
    notes: "Medical appointment",
  },
  // P1 A — May 12
  {
    id: "r11",
    classroomId: "cls-p1-a",
    date: "2026-05-12",
    studentId: "st-p1a-01",
    studentName: "Aline Uwase",
    status: "Present",
  },
  {
    id: "r12",
    classroomId: "cls-p1-a",
    date: "2026-05-12",
    studentId: "st-p1a-02",
    studentName: "Eric Ndayisaba",
    status: "Absent",
  },
  {
    id: "r13",
    classroomId: "cls-p1-a",
    date: "2026-05-12",
    studentId: "st-p1a-03",
    studentName: "Josiane Mukamana",
    status: "Present",
  },
  {
    id: "r14",
    classroomId: "cls-p1-a",
    date: "2026-05-12",
    studentId: "st-p1a-04",
    studentName: "Innocent Habimana",
    status: "Late",
  },
  {
    id: "r15",
    classroomId: "cls-p1-a",
    date: "2026-05-12",
    studentId: "st-p1a-05",
    studentName: "Clarisse Uwineza",
    status: "Present",
  },
  // S3 A — May 13
  {
    id: "r16",
    classroomId: "cls-s3-a",
    date: "2026-05-13",
    studentId: "st-s3a-01",
    studentName: "Yvan Mugabo",
    status: "Present",
    notes: "Class captain",
  },
  {
    id: "r17",
    classroomId: "cls-s3-a",
    date: "2026-05-13",
    studentId: "st-s3a-02",
    studentName: "Thierry Nzeyimana",
    status: "Absent",
  },
  {
    id: "r18",
    classroomId: "cls-s3-a",
    date: "2026-05-13",
    studentId: "st-s3a-03",
    studentName: "Sandrine Umubyeyi",
    status: "Present",
  },
  {
    id: "r19",
    classroomId: "cls-s3-a",
    date: "2026-05-13",
    studentId: "st-s3a-04",
    studentName: "Kevin Nkurunziza",
    status: "Late",
  },
  // S3 A — May 14
  {
    id: "r20",
    classroomId: "cls-s3-a",
    date: "2026-05-14",
    studentId: "st-s3a-01",
    studentName: "Yvan Mugabo",
    status: "Present",
  },
  {
    id: "r21",
    classroomId: "cls-s3-a",
    date: "2026-05-14",
    studentId: "st-s3a-02",
    studentName: "Thierry Nzeyimana",
    status: "Present",
  },
  {
    id: "r22",
    classroomId: "cls-s3-a",
    date: "2026-05-14",
    studentId: "st-s3a-03",
    studentName: "Sandrine Umubyeyi",
    status: "Excused",
    notes: "School trip",
  },
  {
    id: "r23",
    classroomId: "cls-s3-a",
    date: "2026-05-14",
    studentId: "st-s3a-04",
    studentName: "Kevin Nkurunziza",
    status: "Absent",
  },
  // S4 MCB — May 13
  {
    id: "r24",
    classroomId: "cls-s4-mcb",
    date: "2026-05-13",
    studentId: "st-s4mcb-01",
    studentName: "Diane Ingabire",
    status: "Excused",
    notes: "Medical note submitted",
  },
  {
    id: "r25",
    classroomId: "cls-s4-mcb",
    date: "2026-05-13",
    studentId: "st-s4mcb-02",
    studentName: "Frank Nzabonimana",
    status: "Present",
  },
  {
    id: "r26",
    classroomId: "cls-s4-mcb",
    date: "2026-05-13",
    studentId: "st-s4mcb-03",
    studentName: "Cécile Mukamuganga",
    status: "Present",
  },
  {
    id: "r27",
    classroomId: "cls-s4-mcb",
    date: "2026-05-13",
    studentId: "st-s4mcb-04",
    studentName: "Alexis Nkurikiyimfura",
    status: "Late",
  },
];

// ─── Constants ───────────────────────────────────────────────────────────────
const LEVEL_ORDER: EducationLevelName[] = [
  "Nursery",
  "Primary",
  "Lower Secondary",
  "Upper Secondary",
];

const LEVEL_LABELS: Record<EducationLevelName, string> = {
  Nursery: "Nursery",
  Primary: "Primary",
  "Lower Secondary": "Ordinary Level",
  "Upper Secondary": "Advanced Level",
};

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
function formatDateLabel(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function eachDayInRange(start: string, end: string): string[] {
  const days: string[] = [];
  const cur = new Date(`${start}T00:00:00`);
  const last = new Date(`${end}T00:00:00`);
  while (cur <= last) {
    days.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
  }
  return days;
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
  const [selectedLevel, setSelectedLevel] = useState<EducationLevelName | null>(
    null,
  );
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const [selectedClassroomId, setSelectedClassroomId] = useState<string>("");

  const [dateMode, setDateMode] = useState<"single" | "range">("single");
  const [singleDate, setSingleDate] = useState("2026-05-14");
  const [rangeStart, setRangeStart] = useState("2026-05-12");
  const [rangeEnd, setRangeEnd] = useState("2026-05-14");

  // Editable draft for single-date attendance taking
  const [draft, setDraft] = useState<Record<string, DraftEntry>>({});

  // ── Classroom selector ────────────────────────────────────────────────────
  const availableLevels = useMemo(() => {
    const inData = new Set(CLASSROOMS.map((c) => c.level));
    return LEVEL_ORDER.filter((l) => inData.has(l));
  }, []);

  const gradesForLevel = useMemo<string[]>(() => {
    if (!selectedLevel) return [];
    const grades = CLASSROOMS.filter((c) => c.level === selectedLevel).map(
      (c) => c.grade,
    );
    return [...new Set(grades)].sort();
  }, [selectedLevel]);

  const classroomsForGrade = useMemo<Classroom[]>(() => {
    if (!selectedLevel || !selectedGrade) return [];
    return CLASSROOMS.filter(
      (c) => c.level === selectedLevel && c.grade === selectedGrade,
    );
  }, [selectedLevel, selectedGrade]);

  function handleLevelSelect(level: EducationLevelName) {
    if (selectedLevel === level) return;
    setSelectedLevel(level);
    setSelectedGrade(null);
    setSelectedClassroomId("");
  }

  function handleGradeSelect(grade: string) {
    if (selectedGrade === grade) return;
    setSelectedGrade(grade);
    setSelectedClassroomId("");
    const rooms = CLASSROOMS.filter(
      (c) => c.level === selectedLevel && c.grade === grade,
    );
    if (rooms.length === 1) setSelectedClassroomId(rooms[0].id);
  }

  function clearSelection() {
    setSelectedLevel(null);
    setSelectedGrade(null);
    setSelectedClassroomId("");
  }

  const selectedClassroomObj = CLASSROOMS.find(
    (c) => c.id === selectedClassroomId,
  );
  const roster = CLASSROOM_ROSTER[selectedClassroomId] ?? [];

  // ── Draft initialisation (single date) ───────────────────────────────────
  useEffect(() => {
    if (!selectedClassroomId || dateMode !== "single") return;
    const next: Record<string, DraftEntry> = {};
    for (const student of roster) {
      const existing = attendanceRecords.find(
        (r) =>
          r.classroomId === selectedClassroomId &&
          r.studentId === student.id &&
          r.date === singleDate,
      );
      next[student.id] = {
        status: existing?.status ?? null,
        notes: existing?.notes ?? "",
      };
    }
    setDraft(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClassroomId, singleDate, dateMode]);

  function setStatus(studentId: string, status: AttendanceStatus) {
    setDraft((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], status },
    }));
  }

  function setNotes(studentId: string, notes: string) {
    setDraft((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], notes },
    }));
  }

  // ── Summary stats (single date) ───────────────────────────────────────────
  const singleSummary = useMemo(() => {
    const entries = Object.values(draft);
    const marked = entries.filter((e) => e.status !== null);
    return {
      total: roster.length,
      marked: marked.length,
      present: marked.filter((e) => e.status === "Present").length,
      absent: marked.filter((e) => e.status === "Absent").length,
      late: marked.filter((e) => e.status === "Late").length,
      excused: marked.filter((e) => e.status === "Excused").length,
    };
  }, [draft, roster.length]);

  // ── Range summary per student ─────────────────────────────────────────────
  const rangeStudentSummary = useMemo(() => {
    if (!selectedClassroomId || dateMode !== "range") return [];
    const days = eachDayInRange(rangeStart, rangeEnd);
    return roster.map((student) => {
      const records = attendanceRecords.filter(
        (r) =>
          r.classroomId === selectedClassroomId &&
          r.studentId === student.id &&
          r.date >= rangeStart &&
          r.date <= rangeEnd,
      );
      const recorded = records.length;
      const present = records.filter((r) => r.status === "Present").length;
      const pct =
        days.length > 0 ? Math.round((present / days.length) * 100) : 0;
      return { student, recorded, present, total: days.length, pct };
    });
  }, [selectedClassroomId, dateMode, rangeStart, rangeEnd, roster]);

  const noRoster = selectedClassroomId && roster.length === 0;

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Attendance"
        subtitle="School-level classroom attendance records."
        breadcrumbs={["Academics", "Attendance"]}
        actions={
          <>
            <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
              <UserCheck2 size={13} />
              Save Attendance
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
              <Download size={13} />
              Export
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
              <Printer size={13} />
              Print
            </button>
          </>
        }
      />

      {/* ── Classroom selector ─────────────────────────────────────────────── */}
      <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
        <div className="flex items-center justify-between mb-4">
          <p className="body-font text-xs font-semibold text-zinc-500 uppercase tracking-wide">
            Select Classroom
          </p>
          {selectedLevel && (
            <button
              onClick={clearSelection}
              className="inline-flex items-center gap-1 body-font text-xs text-zinc-400 hover:text-zinc-600"
            >
              <X size={11} /> Clear
            </button>
          )}
        </div>

        <div className="space-y-3">
          <SelectorRow label="Level">
            {availableLevels.map((level) => (
              <PillButton
                key={level}
                label={LEVEL_LABELS[level]}
                sublabel={level !== LEVEL_LABELS[level] ? level : undefined}
                active={selectedLevel === level}
                onClick={() => handleLevelSelect(level)}
              />
            ))}
          </SelectorRow>

          {selectedLevel && gradesForLevel.length > 0 && (
            <SelectorRow label="Grade">
              {gradesForLevel.map((grade) => (
                <PillButton
                  key={grade}
                  label={grade}
                  active={selectedGrade === grade}
                  onClick={() => handleGradeSelect(grade)}
                />
              ))}
            </SelectorRow>
          )}

          {selectedGrade && classroomsForGrade.length > 1 && (
            <SelectorRow label="Class">
              {classroomsForGrade.map((room) => (
                <PillButton
                  key={room.id}
                  label={room.subdivision}
                  sublabel={room.subdivisionType}
                  active={selectedClassroomId === room.id}
                  onClick={() => setSelectedClassroomId(room.id)}
                />
              ))}
            </SelectorRow>
          )}

          {selectedClassroomObj && (
            <div className="mt-1 flex items-center gap-2 rounded-xl bg-zinc-50 border border-zinc-100 px-3 py-2">
              <span className="body-font text-xs text-zinc-500">Viewing:</span>
              <span className="body-font text-xs font-semibold text-[#1A1020]">
                {selectedClassroomObj.name}
              </span>
              <span className="body-font text-xs text-zinc-400">·</span>
              <span className="body-font text-xs text-zinc-500">
                {selectedClassroomObj.teacher}
              </span>
            </div>
          )}
        </div>
      </SketchCard>

      {/* ── Date filter ────────────────────────────────────────────────────── */}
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

      {/* ── No classroom selected ─────────────────────────────────────────── */}
      {!selectedClassroomId ? (
        <SketchCard className="rounded-xl bg-white border border-zinc-200/70 p-10">
          <div className="flex flex-col items-center justify-center text-center">
            <CalendarDays size={20} className="text-zinc-400" />
            <p className="mt-2 text-sm font-semibold text-zinc-700">
              No classroom selected
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {!selectedLevel
                ? "Choose a level above to get started."
                : !selectedGrade
                  ? "Now pick a grade."
                  : "Choose a class to view attendance."}
            </p>
          </div>
        </SketchCard>
      ) : noRoster ? (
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
        /* ── Single date: take attendance ──────────────────────────────────── */
        <div className="space-y-4">
          {/* Summary strip */}
          <section className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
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
                {selectedClassroomObj?.name}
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
                    const entry = draft[student.id] ?? {
                      status: null,
                      notes: "",
                    };
                    return (
                      <tr
                        key={student.id}
                        className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors"
                      >
                        <td className="px-4 py-3 text-zinc-400 text-xs font-mono">
                          {student.id}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#1A1020]">
                          {student.name}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1">
                            {STATUS_CONFIG.map(
                              ({ value, short, classes, activeClasses }) => (
                                <button
                                  key={value}
                                  title={value}
                                  onClick={() => setStatus(student.id, value)}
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
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={entry.notes}
                            onChange={(e) =>
                              setNotes(student.id, e.target.value)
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
        /* ── Date range: attendance summary ────────────────────────────────── */
        <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50/60 px-3 py-2">
            <span className="body-font text-sm font-semibold text-[#1A1020]">
              {selectedClassroomObj?.name}
            </span>
            <span className="body-font text-xs text-zinc-500">
              {formatDateLabel(rangeStart)} – {formatDateLabel(rangeEnd)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full body-font text-sm text-left">
              <thead>
                <tr className="text-zinc-400">
                  <th className="px-4 py-2.5 font-medium w-28">Student ID</th>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">Attendance</th>
                </tr>
              </thead>
              <tbody>
                {rangeStudentSummary.map(({ student, present, total, pct }) => (
                  <tr
                    key={student.id}
                    className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors"
                  >
                    <td className="px-4 py-3 text-zinc-400 text-xs font-mono">
                      {student.id}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#1A1020]">
                      {student.name}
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
                ))}
              </tbody>
            </table>
          </div>
        </SketchCard>
      )}
    </div>
  );
}
