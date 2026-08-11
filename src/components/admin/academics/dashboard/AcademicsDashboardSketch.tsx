"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Info,
  ShieldAlert,
  TrendingUp,
  Users,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { useAcademicsStats } from "@/hooks/useAcademicsStats";
import {
  getAtRiskStudents,
  getAttendanceStats,
  type AtRiskStudent,
  type AttendanceStats,
} from "@/lib/academics";
import { getSections, type Section } from "@/lib/classrooms";
import { getTeacherStats, type TeacherStats } from "@/lib/teachers";

type AttendanceDay = AttendanceStats & {
  label: string;
  rate: number;
  completion: number;
};

type GradeEnrollment = {
  name: string;
  students: number;
};

const ATTENDANCE_COLORS = {
  present: "#10B981",
  late: "#F59E0B",
  absent: "#F43F5E",
  excused: "#6366F1",
  unmarked: "#E4E4E7",
};

function recentSchoolDays(count: number) {
  const days: Date[] = [];
  const cursor = new Date();

  while (days.length < count) {
    const weekday = cursor.getDay();
    if (weekday !== 0 && weekday !== 6) days.unshift(new Date(cursor));
    cursor.setDate(cursor.getDate() - 1);
  }

  return days;
}

function toLocalIso(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function AttendanceTrend({
  days,
  isLoading,
}: {
  days: AttendanceDay[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="flex h-52 items-end gap-3" aria-label="Loading attendance trend">
        {[48, 72, 58, 86, 66, 78, 92].map((height, index) => (
          <div key={index} className="flex flex-1 flex-col items-center gap-2">
            <div
              className="w-full max-w-9 animate-pulse rounded-t-lg bg-zinc-100"
              style={{ height: `${height}%` }}
            />
            <div className="h-3 w-7 animate-pulse rounded bg-zinc-100" />
          </div>
        ))}
      </div>
    );
  }

  if (days.every((day) => day.markedCount === 0)) {
    return (
      <div className="flex h-52 flex-col items-center justify-center text-center">
        <CalendarCheck size={22} className="mb-2 text-zinc-300" />
        <p className="body-font text-sm font-semibold text-zinc-600">
          No attendance marked in the last 7 school days
        </p>
        <p className="body-font mt-1 text-xs text-zinc-400">
          The trend will appear once teachers submit registers.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div
        className="flex h-48 items-end gap-2 border-b border-zinc-200 pt-7 sm:gap-4"
        role="img"
        aria-label="Attendance rate for the last seven school days"
      >
        {days.map((day) => {
          const hasMarks = day.markedCount > 0;
          const height = hasMarks ? Math.max(day.rate, 5) : 3;
          return (
            <div key={day.date} className="group relative flex h-full flex-1 items-end justify-center">
              <div
                className={`relative w-full max-w-10 rounded-t-lg transition-colors ${
                  hasMarks
                    ? "bg-[#427AB5] group-hover:bg-[#315F91]"
                    : "bg-zinc-200"
                }`}
                style={{ height: `${height}%` }}
              >
                <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-semibold text-zinc-600">
                  {hasMarks ? `${day.rate}%` : "—"}
                </span>
                <span className="sr-only">
                  {day.label}: {hasMarks ? `${day.rate}% present` : "not marked"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex gap-2 pt-2 sm:gap-4">
        {days.map((day) => (
          <div key={day.date} className="flex-1 text-center">
            <p className="body-font text-[10px] font-semibold uppercase text-zinc-500">
              {day.label}
            </p>
            <p className="body-font mt-0.5 text-[9px] text-zinc-400">
              {day.markedCount > 0 ? `${day.completion}% marked` : "No register"}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function AttendanceDonut({
  attendance,
  isLoading,
}: {
  attendance: AttendanceStats | null;
  isLoading: boolean;
}) {
  const total = attendance?.totalStudents ?? 0;
  const unmarked = Math.max(total - (attendance?.markedCount ?? 0), 0);
  const segments = [
    { label: "Present", value: attendance?.present ?? 0, color: ATTENDANCE_COLORS.present },
    { label: "Late", value: attendance?.late ?? 0, color: ATTENDANCE_COLORS.late },
    { label: "Absent", value: attendance?.absent ?? 0, color: ATTENDANCE_COLORS.absent },
    { label: "Excused", value: attendance?.excused ?? 0, color: ATTENDANCE_COLORS.excused },
    { label: "Unmarked", value: unmarked, color: ATTENDANCE_COLORS.unmarked },
  ];
  const markedPct = total > 0 ? Math.round(((attendance?.markedCount ?? 0) / total) * 100) : 0;
  let cursor = 0;
  const stops = segments
    .filter((segment) => segment.value > 0)
    .map((segment) => {
      const start = cursor;
      cursor += total > 0 ? (segment.value / total) * 100 : 0;
      return `${segment.color} ${start}% ${cursor}%`;
    })
    .join(", ");

  return (
    <div className="grid items-center gap-5 sm:grid-cols-[150px_minmax(0,1fr)]">
      <div
        className="relative mx-auto h-36 w-36 rounded-full"
        style={{
          background: total > 0 && stops ? `conic-gradient(${stops})` : "#F4F4F5",
        }}
        role="img"
        aria-label={`${markedPct}% of today's attendance register is marked`}
      >
        <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-white">
          <span className="atlas-font text-2xl font-black text-[#1A1020]">
            {isLoading ? "—" : `${markedPct}%`}
          </span>
          <span className="body-font text-[10px] uppercase tracking-wide text-zinc-400">
            marked
          </span>
        </div>
      </div>
      <div className="space-y-2.5">
        {segments.map((segment) => (
          <div key={segment.label} className="flex items-center justify-between gap-3">
            <span className="body-font flex items-center gap-2 text-xs text-zinc-500">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: segment.color }}
              />
              {segment.label}
            </span>
            <span className="body-font text-xs font-semibold text-zinc-700">
              {isLoading ? "—" : segment.value.toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function EnrollmentByGrade({
  grades,
  isLoading,
}: {
  grades: GradeEnrollment[];
  isLoading: boolean;
}) {
  const max = Math.max(...grades.map((grade) => grade.students), 1);
  const visible = grades.slice(0, 8);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[72, 45, 88, 58, 68].map((width, index) => (
          <div key={index} className="grid grid-cols-[54px_1fr_30px] items-center gap-3">
            <div className="h-3 animate-pulse rounded bg-zinc-100" />
            <div className="h-2.5 rounded-full bg-zinc-100">
              <div className="h-full animate-pulse rounded-full bg-zinc-200" style={{ width: `${width}%` }} />
            </div>
            <div className="h-3 animate-pulse rounded bg-zinc-100" />
          </div>
        ))}
      </div>
    );
  }

  if (visible.length === 0) {
    return (
      <div className="flex h-44 flex-col items-center justify-center text-center">
        <Users size={22} className="mb-2 text-zinc-300" />
        <p className="body-font text-sm font-semibold text-zinc-600">No classroom enrollment yet</p>
        <p className="body-font mt-1 text-xs text-zinc-400">Assign students to classrooms to compare grades.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {visible.map((grade) => (
        <div key={grade.name} className="grid grid-cols-[58px_1fr_38px] items-center gap-3">
          <span className="body-font truncate text-xs font-medium text-zinc-500" title={grade.name}>
            {grade.name}
          </span>
          <div className="h-2.5 overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-[#7C5AC7]"
              style={{ width: `${Math.max((grade.students / max) * 100, 3)}%` }}
            />
          </div>
          <span className="body-font text-right text-xs font-semibold text-zinc-700">
            {grade.students}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function AcademicsDashboardSketch() {
  const { attendance, conduct, students, isLoading } = useAcademicsStats();
  const [teachers, setTeachers] = useState<TeacherStats | null>(null);
  const [atRisk, setAtRisk] = useState<AtRiskStudent[]>([]);
  const [attendanceTrend, setAttendanceTrend] = useState<AttendanceDay[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [extraLoading, setExtraLoading] = useState(true);
  const [trendLoading, setTrendLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([getTeacherStats(), getAtRiskStudents(75), getSections()])
      .then(([teachersRes, atRiskRes, sectionsRes]) => {
        if (teachersRes.status === "fulfilled") setTeachers(teachersRes.value);
        if (atRiskRes.status === "fulfilled")
          setAtRisk(atRiskRes.value.slice(0, 8));
        if (sectionsRes.status === "fulfilled")
          setSections(sectionsRes.value.items ?? []);
      })
      .finally(() => setExtraLoading(false));

    const dates = recentSchoolDays(7);
    Promise.allSettled(dates.map((date) => getAttendanceStats(toLocalIso(date))))
      .then((results) => {
        const days = results.map((result, index): AttendanceDay => {
          const date = dates[index];
          const fallback: AttendanceStats = {
            present: 0,
            late: 0,
            absent: 0,
            excused: 0,
            totalStudents: 0,
            markedCount: 0,
            notMarkedCount: 0,
            attendanceRate: 0,
            date: toLocalIso(date),
          };
          const stat = result.status === "fulfilled" ? result.value : fallback;
          const rate =
            stat.markedCount > 0
              ? Math.round((stat.present / stat.markedCount) * 100)
              : 0;
          const completion =
            stat.totalStudents > 0
              ? Math.round((stat.markedCount / stat.totalStudents) * 100)
              : 0;
          return {
            ...stat,
            label: date.toLocaleDateString("en-US", { weekday: "short" }),
            rate,
            completion,
          };
        });
        setAttendanceTrend(days);
      })
      .finally(() => setTrendLoading(false));
  }, []);

  const total = attendance?.totalStudents || 0;
  const pct = (n?: number) =>
    total > 0 ? Math.round(((n ?? 0) / total) * 1000) / 10 : 0;
  const formatPct = (value: number) => `${value.toFixed(1)}%`;
  const attendanceRate = pct(attendance?.present);
  const gradeEnrollment = Object.values(
    sections.reduce<Record<string, GradeEnrollment>>((acc, section) => {
      const name = section.gradeName ?? "Unassigned";
      acc[name] ??= { name, students: 0 };
      acc[name].students += section.studentCount ?? 0;
      return acc;
    }, {}),
  ).sort((a, b) => b.students - a.students);

  const metrics = [
    {
      label: "Total Students",
      value: isLoading ? "—" : (students?.totalEnrolled ?? 0).toLocaleString(),
      note: `${isLoading ? "—" : (students?.activeStudents ?? 0)} active`,
      Icon: Users,
      iconBg: "#406AAF",
      iconFg: "#FFFFFF",
    },
    {
      label: "Attendance Today",
      value: isLoading ? "—" : formatPct(attendanceRate),
      note: `${attendance?.present ?? 0} of ${total} present`,
      Icon: CalendarCheck,
      iconBg: "#D8F3E6",
      iconFg: "#166534",
    },
    {
      label: "Discipline Open Cases",
      value: isLoading ? "—" : `${conduct?.activeIncidents ?? 0}`,
      note: `${isLoading ? "—" : (conduct?.totalWarnings ?? 0)} warnings`,
      Icon: ShieldAlert,
      iconBg: "#FFE8BE",
      iconFg: "#8A4B00",
    },
    {
      label: "Teachers",
      value: extraLoading ? "—" : `${teachers?.totalTeachers ?? 0}`,
      note: `${extraLoading ? "—" : (teachers?.activeTeachers ?? 0)} active`,
      Icon: GraduationCap,
      iconBg: "#F7DD7D",
      iconFg: "#1A1020",
    },
  ];

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Overview"
        subtitle="Live operational view of enrolment, attendance, and student conduct."
        breadcrumbs={["Academics", "Overview"]}
      />

      <section className="overflow-hidden rounded-3xl bg-linear-to-b from-white to-[#F7FAFF]">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((item, idx) => (
            <div
              key={item.label}
              className={[
                "p-4 sm:p-5",
                idx < 2
                  ? "sm:border-b sm:border-zinc-200/80 xl:border-b-0"
                  : "",
                idx < 3 ? "xl:border-r xl:border-zinc-200/80" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <p className="body-font text-sm text-zinc-500">{item.label}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div>
                  <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
                    {item.value}
                  </p>
                  <p className="body-font mt-1 text-xs text-zinc-400">
                    {item.note}
                  </p>
                </div>
                <div
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full"
                  style={{ backgroundColor: item.iconBg, color: item.iconFg }}
                >
                  <item.Icon size={18} strokeWidth={2.1} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.75fr)]">
        <SketchCard className="border border-zinc-200/80 bg-white shadow-sm shadow-zinc-950/3">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
                  Attendance Trend
                </h3>
                <TrendingUp size={16} className="text-[#427AB5]" />
              </div>
              <p className="body-font mt-1 text-xs text-zinc-400">
                Present students as a share of submitted registers.
              </p>
            </div>
            <span className="body-font shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-[#315F91]">
              Last 7 school days
            </span>
          </div>
          <AttendanceTrend days={attendanceTrend} isLoading={trendLoading} />
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-zinc-50 px-3 py-2.5">
            <Info size={14} className="mt-0.5 shrink-0 text-zinc-400" />
            <p className="body-font text-[11px] leading-4 text-zinc-500">
              Percentages use marked registers only. The completion label shows how much of each day&apos;s school register was submitted.
            </p>
          </div>
        </SketchCard>

        <SketchCard className="border border-zinc-200/80 bg-white shadow-sm shadow-zinc-950/3">
          <div className="mb-5">
            <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
              Today&apos;s Register
            </h3>
            <p className="body-font mt-1 text-xs text-zinc-400">
              Attendance status and marking coverage.
            </p>
          </div>
          <AttendanceDonut attendance={attendance} isLoading={isLoading} />
        </SketchCard>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.72fr)]">
        <SketchCard
          title="Enrollment by Grade"
          className="border border-zinc-200/80 bg-white shadow-sm shadow-zinc-950/3"
        >
          <EnrollmentByGrade grades={gradeEnrollment} isLoading={extraLoading} />
          {gradeEnrollment.length > 8 ? (
            <p className="body-font mt-4 text-[10px] text-zinc-400">
              Showing the 8 largest grades by assigned students.
            </p>
          ) : null}
        </SketchCard>

        <SketchCard
          title="Conduct Mix"
          className="border border-zinc-200/80 bg-white shadow-sm shadow-zinc-950/3"
        >
          <div className="space-y-4">
            {[
              {
                label: "Warnings",
                value: conduct?.totalWarnings ?? 0,
                color: "bg-amber-400",
              },
              {
                label: "Detentions",
                value: conduct?.totalDetentions ?? 0,
                color: "bg-orange-500",
              },
              {
                label: "Suspensions",
                value: conduct?.totalSuspensions ?? 0,
                color: "bg-rose-500",
              },
            ].map((item) => {
              const maxConduct = Math.max(
                conduct?.totalWarnings ?? 0,
                conduct?.totalDetentions ?? 0,
                conduct?.totalSuspensions ?? 0,
                1,
              );
              return (
                <div key={item.label}>
                  <div className="body-font mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-zinc-500">{item.label}</span>
                    <span className="font-semibold text-zinc-700">
                      {isLoading ? "—" : item.value}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{
                        width: isLoading
                          ? "0%"
                          : `${item.value === 0 ? 0 : Math.max((item.value / maxConduct) * 100, 4)}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-zinc-100 pt-4">
            <div>
              <p className="body-font text-[10px] uppercase tracking-wide text-zinc-400">Open</p>
              <p className="atlas-font mt-1 text-xl font-black text-amber-700">
                {isLoading ? "—" : conduct?.activeIncidents ?? 0}
              </p>
            </div>
            <div>
              <p className="body-font text-[10px] uppercase tracking-wide text-zinc-400">Resolved</p>
              <p className="atlas-font mt-1 text-xl font-black text-emerald-700">
                {isLoading ? "—" : conduct?.resolvedIncidents ?? 0}
              </p>
            </div>
          </div>
        </SketchCard>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* At-risk students (real) */}
        <SketchCard
          title="At-Risk Students"
          className="h-full border border-zinc-200/80 bg-white shadow-sm shadow-zinc-950/3"
        >
          {extraLoading ? (
            <p className="body-font py-6 text-center text-sm text-zinc-400">
              Loading…
            </p>
          ) : atRisk.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 size={20} className="mb-2 text-emerald-500" />
              <p className="body-font text-sm font-semibold text-zinc-600">
                No students below the conduct threshold
              </p>
              <p className="body-font mt-1 text-xs text-zinc-400">
                Everyone is above 75 behaviour points.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full body-font text-sm text-left">
                <thead>
                  <tr className="text-zinc-400">
                    <th className="px-3 py-2 font-medium">Student</th>
                    <th className="px-3 py-2 font-medium">Class</th>
                    <th className="px-3 py-2 font-medium text-right">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {atRisk.map((r) => (
                    <tr key={r.id} className="border-t border-zinc-100">
                      <td className="px-3 py-2.5 font-semibold text-[#1A1020]">
                        {r.student.firstName} {r.student.lastName}
                      </td>
                      <td className="px-3 py-2.5 text-zinc-500">
                        {r.student.grade?.name ?? "—"}
                        {r.student.section?.name
                          ? ` · ${r.student.section.name}`
                          : ""}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${
                            r.currentPoints < 60
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-amber-200 bg-amber-50 text-amber-700"
                          }`}
                        >
                          {r.currentPoints} pts
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SketchCard>

        {/* Enrollment pulse (real) */}
        <SketchCard
          title="Enrollment Pulse"
          className="h-full border border-zinc-200/80 bg-white shadow-sm shadow-zinc-950/3"
        >
          <div className="space-y-3">
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3.5">
              <p className="body-font text-[10px] uppercase tracking-wide text-blue-700">
                Added this week
              </p>
              <p className="atlas-font mt-1 text-2xl font-black text-[#315F91]">
                {isLoading ? "—" : students?.newAdmissionsThisWeek ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-violet-100 bg-violet-50/70 p-3.5">
              <p className="body-font text-[10px] uppercase tracking-wide text-violet-700">
                Admitted this month
              </p>
              <p className="atlas-font mt-1 text-2xl font-black text-violet-800">
                {isLoading ? "—" : students?.newAdmissionsThisMonth ?? 0}
              </p>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-3.5">
              <div>
                <p className="body-font text-[10px] uppercase tracking-wide text-zinc-500">
                  Assigned to a grade
                </p>
                <p className="body-font mt-1 text-xs text-zinc-400">
                  Across configured classrooms
                </p>
              </div>
              <p className="atlas-font text-xl font-black text-[#1A1020]">
                {extraLoading
                  ? "—"
                  : gradeEnrollment
                      .reduce((sum, grade) => sum + grade.students, 0)
                      .toLocaleString()}
              </p>
            </div>
          </div>
        </SketchCard>
      </section>

      {/* Discipline queue (real) */}
      <SketchCard
        title="Discipline Queue"
        className="h-full border border-zinc-200/80 bg-white shadow-sm shadow-zinc-950/3"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
            <AlertTriangle size={16} className="mt-0.5 text-amber-700" />
            <div>
              <p className="text-sm font-semibold text-amber-800">
                {isLoading
                  ? "—"
                  : `${conduct?.activeIncidents ?? 0} active cases`}
              </p>
              <p className="text-xs text-amber-700">Pending resolution.</p>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <CheckCircle2 size={16} className="mt-0.5 text-emerald-700" />
            <div>
              <p className="text-sm font-semibold text-emerald-800">
                {isLoading
                  ? "—"
                  : `${conduct?.resolvedIncidents ?? 0} resolved`}
              </p>
              <p className="text-xs text-emerald-700">Follow-up completed.</p>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
            <Clock3 size={16} className="mt-0.5 text-zinc-700" />
            <div>
              <p className="text-sm font-semibold text-zinc-800">
                {isLoading ? "—" : `${conduct?.totalWarnings ?? 0} warnings`}
              </p>
              <p className="text-xs text-zinc-600">Issued this period.</p>
            </div>
          </div>
        </div>
      </SketchCard>
    </div>
  );
}
