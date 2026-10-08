"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  LogIn,
  LogOut,
  Search,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import GradeLevelPills from "@/components/admin/academics/shared/GradeLevelPills";
import { TableSkeleton } from "@/components/ui/Skeletons";
import {
  listTerms,
  type AcademicTimeline,
} from "@/lib/academic-timelines";
import {
  getGrades,
  getSections,
  type Grade,
  type Section,
} from "@/lib/classrooms";
import {
  fmtTime,
  getCohort,
  getStudentDay,
  getStudentProfile,
  rateTone,
  type Cohort,
  type CohortRow,
  type DailyCampus,
  type ProfileDay,
  type StudentDay,
  type StudentProfile,
} from "@/lib/student-attendance";

function isoDaysAgo(n: number) {
  return new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
}

export default function StudentsAttendanceSketch() {
  const [from, setFrom] = useState(isoDaysAgo(30));
  const [to, setTo] = useState(isoDaysAgo(0));
  // null ⇒ "use the default" (first grade / first class). Set explicitly by
  // the pills. Effective values are derived during render so no sync effect
  // is needed.
  const [gradeId, setGradeId] = useState<string | null>(null);
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [program, setProgram] = useState<"" | "BOARDING" | "DAY">("");
  const [termId, setTermId] = useState("");
  const [terms, setTerms] = useState<AcademicTimeline[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [cohort, setCohort] = useState<Cohort | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [openStudent, setOpenStudent] = useState<{
    id: string;
    name: string;
  } | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([
      getGrades().catch(() => ({ items: [] as Grade[] })),
      getSections().catch(() => ({ items: [] as Section[] })),
      listTerms().catch(() => [] as AcademicTimeline[]),
    ])
      .then(([g, s, academicTerms]) => {
        if (!live) return;
        setGrades(g.items ?? []);
        setSections(s.items ?? []);
        setTerms(
          academicTerms.filter(
            (term) =>
              term.status !== "CANCELLED" &&
              term.startDate.slice(0, 10) <= isoDaysAgo(0),
          ),
        );
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const effGradeId = gradeId ?? grades[0]?.id ?? "";
  const gradeSections = useMemo(
    () => sections.filter((s) => s.gradeId === effGradeId),
    [sections, effGradeId],
  );
  const effSectionId =
    sectionId && gradeSections.some((s) => s.id === sectionId)
      ? sectionId
      : (gradeSections[0]?.id ?? "");

  useEffect(() => {
    if (!effGradeId) return;
    let live = true;
    getCohort({
      from,
      to,
      gradeId: effGradeId,
      sectionId: effSectionId || undefined,
      program: program || undefined,
    })
      .then((c) => live && setCohort(c))
      .catch(() => live && setCohort(null))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [from, to, effGradeId, effSectionId, program]);

  const q = search.trim().toLowerCase();
  const rosterRows = useMemo<CohortRow[]>(() => {
    const rows = cohort?.students ?? [];
    return q ? rows.filter((s) => s.name.toLowerCase().includes(q)) : rows;
  }, [cohort, q]);

  function selectTerm(id: string) {
    setTermId(id);
    if (!id) return;

    const term = terms.find((item) => item.id === id);
    if (!term) return;

    const today = isoDaysAgo(0);
    const termFrom = term.startDate.slice(0, 10);
    const termTo = term.endDate.slice(0, 10);
    setFrom(termFrom);
    setTo(termTo > today ? today : termTo);
  }

  function selectCustomFrom(value: string) {
    setTermId("");
    setFrom(value);
  }

  function selectCustomTo(value: string) {
    setTermId("");
    setTo(value);
  }

  // ── Inline student detail — replaces the roster in place ──────────────────
  if (openStudent) {
    return (
      <div className="space-y-5">
        <AcademicsSectionHeader
          title={openStudent.name}
          subtitle={`Campus attendance · ${from} – ${to}`}
          breadcrumbs={["Attendance", "Students", openStudent.name]}
          actions={
            <button
              onClick={() => setOpenStudent(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              <ArrowLeft size={13} /> All students
            </button>
          }
        />
        <StudentDetailView
          key={openStudent.id}
          studentId={openStudent.id}
          date={to}
          from={from}
          to={to}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Students"
        subtitle="Per-student campus attendance — check-in / check-out patterns, a day-by-day trace and risk signals."
        breadcrumbs={["Attendance", "Students"]}
        actions={
          <div className="flex items-center gap-2">
            <select
              value={termId}
              onChange={(e) => selectTerm(e.target.value)}
              aria-label="Academic term"
              className="max-w-56 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs text-[#1A1020]"
            >
              <option value="">Custom date range</option>
              {terms.map((term) => (
                <option key={term.id} value={term.id}>
                  {term.name} · {term.academicYear}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={from}
              max={to}
              onChange={(e) => selectCustomFrom(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs text-[#1A1020]"
            />
            <span className="body-font text-xs text-zinc-400">to</span>
            <input
              type="date"
              value={to}
              min={from}
              max={isoDaysAgo(0)}
              onChange={(e) => selectCustomTo(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs text-[#1A1020]"
            />
          </div>
        }
      />

      {grades.length > 0 && (
        <div className="space-y-3">
          <GradeLevelPills
            grades={grades}
            value={effGradeId}
            onChange={(id) => {
              setGradeId(id);
              setSectionId(null);
            }}
          />
          {gradeSections.length > 0 && (
            <div className="flex items-start gap-3">
              <span className="body-font w-20 shrink-0 pt-2.5 text-right text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                Class
              </span>
              <ChevronRight
                size={13}
                className="mt-2.5 shrink-0 text-zinc-300"
              />
              <div className="flex flex-wrap gap-2">
                {gradeSections.map((s) => (
                  <ClassPill
                    key={s.id}
                    label={s.name}
                    active={effSectionId === s.id}
                    onClick={() => setSectionId(s.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative block w-56">
          <Search
            size={13}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name…"
            className="w-full rounded-lg border border-zinc-200 bg-white py-1.5 pl-8 pr-3 body-font text-xs text-[#1A1020] outline-none focus:border-[#427AB5] focus:ring-2 focus:ring-[#427AB5]/10"
          />
        </label>

        {/* Boarders live on campus already — the gate tap doesn't mean the
            same thing for them as it does for a day scholar, so keep the
            two separable rather than lumped into one roster/rate. */}
        <div className="flex items-center gap-1.5">
          {(
            [
              ["", "All students"],
              ["DAY", "Day scholars"],
              ["BOARDING", "Boarding"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value || "all"}
              onClick={() => setProgram(value)}
              className={`inline-flex items-center rounded-lg border px-2.5 py-1.5 body-font text-xs font-semibold transition-colors ${
                program === value
                  ? "border-[#427AB5] bg-[#427AB5] text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <TableSkeleton columns={5} minWidth="520px" />
      ) : (
        <RosterTable
          rows={rosterRows}
          empty={
            q
              ? "No students match that name."
              : "No campus attendance in this range yet."
          }
          onOpen={(id, name) => setOpenStudent({ id, name })}
        />
      )}
    </div>
  );
}

/* ─── roster ─────────────────────────────────────────────────────────────── */

function RosterTable({
  rows,
  empty,
  onOpen,
}: {
  rows: CohortRow[];
  empty: string;
  onOpen: (id: string, name: string) => void;
}) {
  if (rows.length === 0) {
    return (
      <p className="body-font text-sm text-zinc-400 py-10 text-center">
        {empty}
      </p>
    );
  }
  const sorted = [...rows].sort((a, b) => a.campusRate - b.campusRate);
  return (
    <div className="overflow-x-auto">
      <table className="w-full body-font text-sm" style={{ minWidth: "520px" }}>
        <thead>
          <tr className="border-b border-zinc-200 text-left text-[11px] uppercase tracking-wide text-zinc-400">
            <th className="px-3 py-2.5 font-semibold">Student</th>
            <th className="px-3 py-2.5 font-semibold">Class</th>
            <th className="px-3 py-2.5 font-semibold">Program</th>
            <th className="px-3 py-2.5 text-right font-semibold">
              Campus rate
            </th>
            <th className="w-8" />
          </tr>
        </thead>
        <tbody>
          {sorted.map((s) => (
            <tr
              key={s.studentId}
              onClick={() => onOpen(s.studentId, s.name)}
              className="cursor-pointer text-[#1A1020] transition-colors hover:bg-zinc-50"
            >
              <td className="px-3 py-2.5">
                <span className="font-semibold">{s.name}</span>
                {s.atRisk && (
                  <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                    <AlertTriangle size={9} /> At risk
                  </span>
                )}
                <p className="text-xs text-zinc-400">{s.displayId}</p>
              </td>
              <td className="px-3 py-2.5 text-zinc-500">
                {[s.grade, s.section].filter(Boolean).join(" ") || "—"}
              </td>
              <td className="px-3 py-2.5">
                {s.program ? (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                      s.program === "BOARDING"
                        ? "bg-[#406AAF]/10 text-[#406AAF]"
                        : "bg-amber-400/15 text-amber-700"
                    }`}
                  >
                    {s.program === "BOARDING" ? "Boarding" : "Day"}
                  </span>
                ) : (
                  <span className="text-zinc-300">—</span>
                )}
              </td>
              <td
                className={`px-3 py-2.5 text-right font-bold ${rateTone(s.campusRate)}`}
              >
                {s.campusRate}%
              </td>
              <td className="pr-3 text-right text-zinc-300">
                <ChevronRight size={14} className="inline" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ─── inline student detail ────────────────────────────────────────────── */

function StudentDetailView({
  studentId,
  date,
  from,
  to,
}: {
  studentId: string;
  date: string;
  from: string;
  to: string;
}) {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [day, setDay] = useState<StudentDay | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    Promise.all([
      getStudentProfile(studentId, { from, to }).catch(() => null),
      getStudentDay(studentId, date).catch(() => null),
    ])
      .then(([p, d]) => {
        if (!live) return;
        setProfile(p);
        setDay(d);
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [studentId, date, from, to]);

  if (loading) {
    return <TableSkeleton columns={4} minWidth="520px" />;
  }
  if (!profile) {
    return (
      <p className="body-font py-10 text-center text-sm text-zinc-400">
        Couldn’t load this student’s attendance.
      </p>
    );
  }

  const { student, campus, signals, dayOfWeek, weekly, daily } = profile;
  const sub = [student.grade, student.section, student.gender]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-5">
      {sub && (
        <p className="body-font text-xs text-zinc-400">
          {sub} · {day?.student.displayId ?? ""}
        </p>
      )}

      {signals.chronicAbsence && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2.5">
          <AlertTriangle size={14} className="mt-0.5 shrink-0 text-rose-600" />
          <p className="body-font text-xs leading-5 text-rose-700">
            Chronic absence — {campus.absentDays} days absent over{" "}
            {profile.range.schoolDays} school days (threshold{" "}
            {signals.chronicThresholdPct}%).
          </p>
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <DimensionCard
          icon={<LogIn size={16} />}
          headline="On-campus attendance"
          blurb="Gate check-in / check-out"
          rate={campus.rate}
          rows={[
            ["Present days", `${campus.presentDays}`],
            ["Late days", `${campus.lateDays}`],
            ["Absent days", `${campus.absentDays}`],
            ["Excused days", `${campus.excusedDays}`],
            [
              "Punctuality",
              campus.punctualityRate === null
                ? "—"
                : `${campus.punctualityRate}%`,
            ],
            ["Avg arrival", fmtArrival(campus.avgArrivalMinutes)],
            [
              "Check-out rate",
              campus.checkoutRate === null ? "—" : `${campus.checkoutRate}%`,
            ],
            [
              "Full-cycle rate",
              campus.cycleCompleteRate === null
                ? "—"
                : `${campus.cycleCompleteRate}%`,
            ],
            ["Absence streak now", `${campus.currentAbsenceStreak}d`],
            [
              "Longest present / absent",
              `${campus.longestPresentStreak}d / ${campus.longestAbsentStreak}d`,
            ],
          ]}
        />
        <SignalPanel signals={signals} campus={campus} />
      </div>

      <div className="rounded-2xl border border-zinc-200/70 bg-white p-4">
        <h3 className="atlas-font text-md font-black text-[#1A1020]">
          Day-by-day trace
        </h3>
        <p className="body-font text-xs text-zinc-400">
          Colour = campus status · {from} – {to}
        </p>
        <CalendarTrace daily={daily} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200/70 bg-white p-4">
          <h3 className="atlas-font text-md font-black text-[#1A1020]">
            By day of week
          </h3>
          <p className="body-font text-xs text-zinc-400">
            Campus attendance rate per weekday
          </p>
          <MiniBars
            data={dayOfWeek.map((d) => ({
              label: d.label,
              value: d.rate,
              sub: `${d.present}/${d.schoolDays}`,
            }))}
          />
        </div>
        <div className="rounded-2xl border border-zinc-200/70 bg-white p-4">
          <h3 className="atlas-font text-md font-black text-[#1A1020]">
            Weekly trend
          </h3>
          <p className="body-font text-xs text-zinc-400">
            Campus attendance rate, week by week
          </p>
          <WeeklyTrend weekly={weekly} />
        </div>
      </div>

      {day && day.timeline.length > 0 && (
        <div className="rounded-2xl border border-zinc-200/70 bg-white p-4">
          <h3 className="atlas-font text-md font-black text-[#1A1020]">
            Cycle for {date}
          </h3>
          <ol className="mt-3 space-y-1.5">
            {day.timeline.map((ev, i) => (
              <li
                key={i}
                className="flex items-center gap-2.5 rounded-lg border border-zinc-100 bg-zinc-50/60 px-2.5 py-2 body-font text-xs"
              >
                {ev.kind === "check-in" && (
                  <>
                    <LogIn size={13} className="text-emerald-600" />
                    <span className="font-semibold text-[#1A1020]">
                      Checked in
                    </span>
                    <span className="text-zinc-400">
                      {fmtTime(ev.at)} · {ev.status}
                    </span>
                  </>
                )}
                {ev.kind === "check-out" && (
                  <>
                    <LogOut size={13} className="text-zinc-500" />
                    <span className="font-semibold text-[#1A1020]">
                      Checked out
                    </span>
                    <span className="text-zinc-400">{fmtTime(ev.at)}</span>
                  </>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

/* ─── detail helpers ──────────────────────────────────────────────────── */

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const CAMPUS_CLR: Record<DailyCampus, { bg: string; label: string }> = {
  PRESENT: { bg: "#10B981", label: "Present" },
  LATE: { bg: "#F59E0B", label: "Late" },
  ABSENT: { bg: "#F43F5E", label: "Absent" },
  EXCUSED: { bg: "#8B5CF6", label: "Excused" },
  NONE: { bg: "#F4F4F5", label: "No record" },
};

function barTone(v: number) {
  return v < 75 ? "#F43F5E" : v < 90 ? "#F59E0B" : "#10B981";
}

function fmtArrival(min: number | null): string {
  if (min === null) return "—";
  if (Math.abs(min) <= 2) return "on time";
  return min > 0 ? `${min} min late` : `${-min} min early`;
}

function DimensionCard({
  icon,
  headline,
  blurb,
  rate,
  rows,
}: {
  icon: React.ReactNode;
  headline: string;
  blurb: string;
  rate: number | null;
  rows: Array<[string, string]>;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200/70 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF4FC] text-[#406AAF]">
            {icon}
          </span>
          <div>
            <h3 className="atlas-font text-md font-black text-[#1A1020]">
              {headline}
            </h3>
            <p className="body-font text-[11px] text-zinc-400">{blurb}</p>
          </div>
        </div>
        <span className={`atlas-font text-3xl font-black ${rateTone(rate)}`}>
          {rate === null ? "—" : `${rate}%`}
        </span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4">
        {rows.map(([k, v]) => (
          <div
            key={k}
            className="flex items-baseline justify-between gap-2 border-b border-zinc-100 py-1"
          >
            <dt className="body-font text-[11px] text-zinc-400">{k}</dt>
            <dd className="body-font text-xs font-semibold text-[#1A1020]">
              {v}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const SIGNAL_DEFS: Array<{
  key: keyof StudentProfile["signals"];
  label: string;
  hint: string;
}> = [
  {
    key: "chronicAbsence",
    label: "Chronic absence",
    hint: "Campus rate below threshold, or >10 days absent",
  },
  {
    key: "declining",
    label: "Declining trend",
    hint: "Recent campus rate ≥10pp below the earlier half",
  },
  {
    key: "frequentLate",
    label: "Frequently late",
    hint: "≥20% of present days were late arrivals",
  },
  {
    key: "chronicLeaver",
    label: "Leaves early",
    hint: "≥30% of days had an incomplete check-in / check-out cycle",
  },
];

function SignalPanel({
  signals,
  campus,
}: {
  signals: StudentProfile["signals"];
  campus: StudentProfile["campus"];
}) {
  const active = SIGNAL_DEFS.filter((d) => signals[d.key]);
  return (
    <div className="rounded-2xl border border-zinc-200/70 bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="atlas-font text-md font-black text-[#1A1020]">
            Risk signals
          </h3>
          <p className="body-font text-xs text-zinc-400">
            Derived from the campus attendance record
          </p>
        </div>
        <span
          className={`body-font shrink-0 rounded-full px-2 py-1 text-[11px] font-bold ${
            active.length
              ? "bg-rose-50 text-rose-700"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {active.length ? `${active.length} active` : "No flags"}
        </span>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {SIGNAL_DEFS.map((d) => {
          const on = signals[d.key];
          return (
            <div
              key={d.key}
              title={d.hint}
              className={`rounded-xl border px-3 py-2 ${
                on
                  ? "border-rose-200 bg-rose-50/60"
                  : "border-zinc-200/70 bg-zinc-50/40"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    on ? "bg-rose-500" : "bg-zinc-300"
                  }`}
                />
                <span
                  className={`body-font text-xs font-semibold ${
                    on ? "text-rose-700" : "text-zinc-500"
                  }`}
                >
                  {d.label}
                </span>
              </div>
              <p className="body-font mt-0.5 text-[10px] leading-tight text-zinc-400">
                {d.hint}
              </p>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 body-font text-[11px] text-zinc-500">
        <span>
          Trend delta{" "}
          <strong
            className={
              signals.trendDelta < 0 ? "text-rose-600" : "text-emerald-600"
            }
          >
            {signals.trendDelta > 0 ? "+" : ""}
            {signals.trendDelta}pp
          </strong>
        </span>
        <span>
          Chronic threshold{" "}
          <strong className="text-[#1A1020]">
            {signals.chronicThresholdPct}%
          </strong>
        </span>
        <span>
          Absence streak now{" "}
          <strong className="text-[#1A1020]">
            {campus.currentAbsenceStreak}d
          </strong>
        </span>
      </div>
    </div>
  );
}

function CalendarTrace({ daily }: { daily: ProfileDay[] }) {
  if (daily.length === 0) {
    return (
      <p className="body-font py-8 text-center text-xs text-zinc-400">
        No school days in this range.
      </p>
    );
  }
  const weeks = new Map<string, (ProfileDay | null)[]>();
  for (const d of daily) {
    const dt = new Date(`${d.date}T00:00:00`);
    const dow = (dt.getDay() + 6) % 7; // Mon = 0
    const monday = new Date(dt);
    monday.setDate(dt.getDate() - dow);
    const wk = monday.toISOString().slice(0, 10);
    const row = weeks.get(wk) ?? Array<ProfileDay | null>(7).fill(null);
    row[dow] = d;
    weeks.set(wk, row);
  }
  const rows = [...weeks.entries()].sort(([a], [b]) => a.localeCompare(b));
  const DOW = ["M", "T", "W", "T", "F", "S", "S"];

  return (
    <div className="mt-4 overflow-x-auto">
      <div
        className="inline-grid gap-1"
        style={{ gridTemplateColumns: "auto repeat(7, 1.5rem)" }}
      >
        <span />
        {DOW.map((l, i) => (
          <span
            key={i}
            className="body-font text-center text-[9px] font-semibold text-zinc-400"
          >
            {l}
          </span>
        ))}
        {rows.map(([wk, row]) => {
          const m = new Date(`${wk}T00:00:00`);
          return (
            <Fragment key={wk}>
              <span className="body-font pr-1 text-right text-[9px] leading-6 text-zinc-400">
                {MONTHS[m.getMonth()]} {m.getDate()}
              </span>
              {row.map((d, i) => {
                if (!d) {
                  return (
                    <span key={i} className="h-6 w-6 rounded-md bg-zinc-50" />
                  );
                }
                const c = CAMPUS_CLR[d.campus];
                const dt = new Date(`${d.date}T00:00:00`);
                return (
                  <span
                    key={i}
                    title={`${MONTHS[dt.getMonth()]} ${dt.getDate()} · ${c.label}`}
                    className="h-6 w-6 rounded-md"
                    style={{ backgroundColor: c.bg }}
                  />
                );
              })}
            </Fragment>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 body-font text-[11px] text-zinc-500">
        {(["PRESENT", "LATE", "ABSENT", "EXCUSED"] as DailyCampus[]).map(
          (k) => (
            <span key={k} className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: CAMPUS_CLR[k].bg }}
              />
              {CAMPUS_CLR[k].label}
            </span>
          ),
        )}
      </div>
    </div>
  );
}

function MiniBars({
  data,
}: {
  data: Array<{ label: string; value: number; sub?: string }>;
}) {
  if (data.length === 0) {
    return (
      <p className="body-font py-6 text-center text-xs text-zinc-400">
        No data.
      </p>
    );
  }
  return (
    <div className="mt-4 flex items-end gap-2">
      {data.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center">
          <span className="body-font mb-1 text-[10px] font-semibold text-zinc-500">
            {d.value}%
          </span>
          <div className="flex h-24 w-full max-w-10 items-end rounded-t bg-zinc-100">
            <div
              className="w-full rounded-t"
              style={{
                height: `${Math.max(d.value, 3)}%`,
                backgroundColor: barTone(d.value),
              }}
            />
          </div>
          <span className="body-font mt-1 text-[10px] text-zinc-400">
            {d.label}
          </span>
          {d.sub && (
            <span className="body-font text-[9px] text-zinc-300">{d.sub}</span>
          )}
        </div>
      ))}
    </div>
  );
}

function WeeklyTrend({ weekly }: { weekly: StudentProfile["weekly"] }) {
  if (weekly.length === 0) {
    return (
      <p className="body-font py-6 text-center text-xs text-zinc-400">
        No weeks in this range.
      </p>
    );
  }
  return (
    <div className="mt-4">
      <div className="flex items-end gap-2">
        {weekly.map((w) => {
          const m = new Date(`${w.weekStart}T00:00:00`);
          return (
            <div
              key={w.weekStart}
              className="flex flex-1 flex-col items-center"
            >
              <span className="body-font mb-1 text-[10px] font-semibold text-zinc-500">
                {w.campusRate}%
              </span>
              <div className="flex h-24 w-full max-w-8 items-end rounded-t bg-zinc-100">
                <div
                  className="w-full rounded-t"
                  style={{
                    height: `${Math.max(w.campusRate, 3)}%`,
                    backgroundColor: barTone(w.campusRate),
                  }}
                />
              </div>
              <span className="body-font mt-1 text-[9px] text-zinc-400">
                {MONTHS[m.getMonth()]} {m.getDate()}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── bits ──────────────────────────────────────────────────────────────── */

function ClassPill({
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
      className={`inline-flex items-center rounded-xl border px-3.5 py-2 body-font text-sm font-semibold transition-colors ${
        active
          ? "border-[#427AB5] bg-[#427AB5] text-white"
          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
      }`}
    >
      {label}
    </button>
  );
}
