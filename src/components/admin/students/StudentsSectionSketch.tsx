"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, TrendingUp, TrendingDown, Minus } from "lucide-react";
import SketchPill from "@/components/admin/common/SketchPill";
import { Skeleton } from "@/components/ui/Skeletons";
import { api } from "@/lib/api";

// ── primitives ────────────────────────────────────────────────────────────────

function Select({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none body-font text-xs border border-zinc-200 rounded-lg pl-3 pr-7 py-1.5 text-zinc-600 bg-white outline-none focus:border-[#406AAF] cursor-pointer"
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
    </div>
  );
}

function StatCard({ label, value, sub, color = "#406AAF" }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="rounded-xl bg-white border border-zinc-200/70 p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="body-font text-xs text-zinc-400">{label}</p>
        <span className="mt-0.5 h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
      </div>
      <p className="atlas-font mt-2 text-2xl font-black text-[#1A1020]">{value}</p>
      {sub && <p className="body-font mt-1 text-xs text-zinc-400">{sub}</p>}
    </div>
  );
}

function EmptyState({ msg }: { msg: string }) {
  return (
    <div className="py-10 text-center">
      <p className="body-font text-sm text-zinc-400">{msg}</p>
    </div>
  );
}

// ── attendance types ──────────────────────────────────────────────────────────

interface AttendanceAnalytics {
  attendanceRate: number;
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  streak: number;
  longestStreak: number;
  trend: "up" | "down" | "stable";
  riskLevel: "low" | "medium" | "high" | "critical";
  lastAbsenceDate: string | null;
  averageCheckInTime: string | null;
  attendanceHistory: { date: string; status: string; checkInTime: string | null }[];
}

const STATUS_TONE: Record<string, "good" | "warn" | "bad"> = {
  PRESENT: "good",
  LATE: "warn",
  ABSENT: "bad",
  EXCUSED: "warn",
};

function AttendanceTab({ studentId }: { studentId: string }) {
  const [data, setData] = useState<AttendanceAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("month");

  useEffect(() => {
    api
      .get<AttendanceAnalytics>(`/attendance/analytics/student/${studentId}`, { period })
      .then((r) => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [studentId, period]);

  if (loading)
    return (
      <div className="space-y-3 py-6">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    );
  if (!data) return <EmptyState msg="No attendance data available." />;

  const TrendIcon = data.trend === "up" ? TrendingUp : data.trend === "down" ? TrendingDown : Minus;
  const trendColor = data.trend === "up" ? "#10B981" : data.trend === "down" ? "#EF4444" : "#94A3B8";

  const riskColors: Record<string, string> = { low: "#10B981", medium: "#F59E0B", high: "#F97316", critical: "#EF4444" };

  return (
    <div className="space-y-4">
      {/* Summary stats */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Attendance Rate" value={`${data.attendanceRate}%`} sub={`${data.totalDays} school days recorded`} />
        <StatCard label="Present" value={String(data.presentDays)} sub={`${data.lateDays} late arrivals`} color="#10B981" />
        <StatCard label="Absent" value={String(data.absentDays)} sub={data.excusedDays ? `${data.excusedDays} excused` : undefined} color="#EF4444" />
        <StatCard label="Current Streak" value={`${data.streak} days`} sub={`Best: ${data.longestStreak} days`} color="#406AAF" />
      </div>

      {/* Trend + risk */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-white border border-zinc-200/70 p-4 flex items-center gap-4">
          <TrendIcon size={28} color={trendColor} />
          <div>
            <p className="body-font text-xs text-zinc-400">Trend</p>
            <p className="atlas-font text-lg font-black capitalize" style={{ color: trendColor }}>{data.trend}</p>
            {data.averageCheckInTime && (
              <p className="body-font text-xs text-zinc-400 mt-0.5">Avg check-in {data.averageCheckInTime}</p>
            )}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-zinc-200/70 p-4">
          <p className="body-font text-xs text-zinc-400">Risk Level</p>
          <p className="atlas-font mt-1 text-lg font-black capitalize" style={{ color: riskColors[data.riskLevel] }}>{data.riskLevel}</p>
          {data.lastAbsenceDate && (
            <p className="body-font text-xs text-zinc-400 mt-0.5">
              Last absence: {new Date(data.lastAbsenceDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
            </p>
          )}
        </div>
      </div>

      {/* History table */}
      <div className="rounded-2xl bg-white border border-zinc-200/70 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">Attendance Log</h3>
          <Select options={["month", "term", "year"]} value={period} onChange={setPeriod} />
        </div>
        {data.attendanceHistory.length === 0 ? (
          <EmptyState msg="No records for this period." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full body-font text-sm" style={{ minWidth: "400px" }}>
              <thead>
                <tr className="text-left text-zinc-400">
                  {["Date", "Check-in", "Status"].map((col) => (
                    <th key={col} className="px-4 py-2.5 font-medium">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.attendanceHistory.slice(0, 30).map((r, i) => (
                  <tr key={i} className="border-t border-zinc-100 text-[#1A1020]">
                    <td className="px-4 py-3">
                      {new Date(r.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-4 py-3 text-zinc-500">{r.checkInTime ?? "—"}</td>
                    <td className="px-4 py-3">
                      <SketchPill tone={STATUS_TONE[r.status] ?? "warn"}>
                        {r.status.charAt(0) + r.status.slice(1).toLowerCase()}
                      </SketchPill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── grade types ───────────────────────────────────────────────────────────────

interface StudentGrade {
  id: string;
  subjectId: string;
  term: string;
  percentage: number;
  comment?: string;
  createdAt?: string;
  updatedAt?: string;
  subject: { name: string; code: string };
}

// ── academic types ────────────────────────────────────────────────────────────

interface ReportCard {
  id: string;
  term: string;
  academicYear?: string;
  grade?: string;
  overallGrade?: string;
  overallScore?: number;
  rank?: number;
  totalStudents?: number;
  remarks?: string;
  status: string;
  publishedAt?: string;
  fileUrl?: string;
  fileName?: string;
  metadata?: Record<string, unknown>;
}

function AcademicTab({ studentId }: { studentId: string }) {
  const [cards, setCards] = useState<ReportCard[]>([]);
  const [grades, setGrades] = useState<StudentGrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [termFilter, setTermFilter] = useState("All terms");

  useEffect(() => {
    Promise.all([
      api
        .get<ReportCard[]>("/academics/report-cards", { studentId })
        .then((response) => response.data ?? [])
        .catch(() => []),
      api
        .get<StudentGrade[]>("/academics/grades", { studentId })
        .then((response) => response.data ?? [])
        .catch(() => []),
    ])
      .then(([reportCards, studentGrades]) => {
        setCards(reportCards);
        setGrades(studentGrades);
      })
      .finally(() => setLoading(false));
  }, [studentId]);

  const terms = useMemo(
    () =>
      Array.from(new Set([...grades.map((grade) => grade.term), ...cards.map((card) => card.term)]))
        .filter(Boolean)
        .sort((a, b) => b.localeCompare(a)),
    [cards, grades],
  );
  const visibleGrades =
    termFilter === "All terms" ? grades : grades.filter((grade) => grade.term === termFilter);
  const published = cards.filter((card) => card.status === "PUBLISHED");
  const latest = published[0] ?? cards[0] ?? null;
  const latestGradeTerm = grades[0]?.term ?? "";
  const latestTermGrades = grades.filter((grade) => grade.term === latestGradeTerm);
  const latestAverage =
    latestTermGrades.length > 0
      ? latestTermGrades.reduce((sum, grade) => sum + grade.percentage, 0) /
        latestTermGrades.length
      : null;

  if (loading) {
    return (
      <div className="space-y-3 py-6">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    );
  }
  if (cards.length === 0 && grades.length === 0) {
    return <EmptyState msg="No subject grades or report cards are on file for this student." />;
  }

  const reportGrade = (card: ReportCard) => card.overallGrade ?? card.grade ?? "—";

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {latest ? (
          <>
            <StatCard label="Overall Grade" value={reportGrade(latest)} sub={latest.term} />
            <StatCard
              label="Overall Score"
              value={latest.overallScore != null ? `${latest.overallScore}%` : "—"}
              color="#F7DD7D"
            />
            <StatCard
              label="Class Rank"
              value={
                latest.rank != null
                  ? `${latest.rank}${latest.totalStudents ? ` / ${latest.totalStudents}` : ""}`
                  : "—"
              }
              color="#406AAF"
            />
            <StatCard label="Academic Year" value={latest.academicYear ?? "—"} color="#8B5CF6" />
          </>
        ) : (
          <>
            <StatCard
              label="Latest Average"
              value={latestAverage != null ? `${latestAverage.toFixed(1)}%` : "—"}
              sub={latestGradeTerm || undefined}
            />
            <StatCard label="Subjects Graded" value={String(latestTermGrades.length)} />
          </>
        )}
      </div>

      <div className="rounded-2xl border border-zinc-200/70 bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
              Subject Grades
            </h3>
            <p className="body-font mt-0.5 text-xs text-zinc-400">
              {visibleGrades.length} result{visibleGrades.length === 1 ? "" : "s"}
              {latestAverage != null && latestGradeTerm
                ? ` · Latest average ${latestAverage.toFixed(1)}% in ${latestGradeTerm}`
                : ""}
            </p>
          </div>
          {terms.length > 1 && (
            <Select
              options={["All terms", ...terms]}
              value={termFilter}
              onChange={setTermFilter}
            />
          )}
        </div>

        {visibleGrades.length === 0 ? (
          <EmptyState msg="No subject grades for this term." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full body-font text-sm" style={{ minWidth: "680px" }}>
              <thead>
                <tr className="text-left text-zinc-400">
                  {["Subject", "Term", "Score", "Grade", "Teacher Comment"].map((column) => (
                    <th key={column} className="px-4 py-2.5 font-medium">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleGrades.map((grade) => (
                  <tr key={grade.id} className="border-t border-zinc-100 text-[#1A1020]">
                    <td className="px-4 py-3 font-medium">
                      {grade.subject.name}
                      {grade.subject.code ? (
                        <span className="ml-2 text-xs font-normal text-zinc-400">
                          {grade.subject.code}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-zinc-500">{grade.term}</td>
                    <td className="px-4 py-3 font-semibold">{grade.percentage.toFixed(1)}%</td>
                    <td className="px-4 py-3">
                      <span style={{ color: gradeColor(grade.percentage) }}>
                        {gradeLabel(grade.percentage)}
                      </span>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-zinc-500">
                      {grade.comment || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-zinc-200/70 bg-white p-4 sm:p-5">
        <h3 className="atlas-font text-md mb-4 font-black tracking-tight text-[#1A1020]">
          Report Cards
        </h3>
        {cards.length === 0 ? (
          <EmptyState msg="No report cards on file for this student." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full body-font text-sm" style={{ minWidth: "860px" }}>
              <thead>
                <tr className="text-left text-zinc-400">
                  {["Term", "Academic Year", "Grade", "Score", "Rank", "Status", "Remarks", "File"].map(
                    (column) => (
                      <th key={column} className="px-4 py-2.5 font-medium">
                        {column}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {cards.map((card) => (
                  <tr key={card.id} className="border-t border-zinc-100 text-[#1A1020]">
                    <td className="px-4 py-3 font-medium">{card.term}</td>
                    <td className="px-4 py-3 text-zinc-500">{card.academicYear ?? "—"}</td>
                    <td className="px-4 py-3">{reportGrade(card)}</td>
                    <td className="px-4 py-3">
                      {card.overallScore != null ? `${card.overallScore}%` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {card.rank != null
                        ? `${card.rank}${card.totalStudents ? ` / ${card.totalStudents}` : ""}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <SketchPill tone={card.status === "PUBLISHED" ? "good" : "warn"}>
                        {card.status.charAt(0) + card.status.slice(1).toLowerCase()}
                      </SketchPill>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-zinc-500">{card.remarks || "—"}</td>
                    <td className="px-4 py-3">
                      {card.fileUrl ? (
                        <a
                          href={card.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-[#406AAF] hover:underline"
                        >
                          {card.fileName || "Open PDF"}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── overview

function gradeLabel(pct: number) {
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 75) return "B+";
  if (pct >= 70) return "B";
  if (pct >= 65) return "C+";
  if (pct >= 60) return "C";
  if (pct >= 50) return "D";
  return "F";
}

function gradeColor(pct: number) {
  if (pct >= 75) return "#406AAF";
  if (pct >= 60) return "#F59E0B";
  return "#EF4444";
}

function OverviewTab({ studentId }: { studentId: string }) {
  const [att, setAtt] = useState<AttendanceAnalytics | null>(null);
  const [latestCard, setLatestCard] = useState<ReportCard | null>(null);
  const [grades, setGrades] = useState<StudentGrade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<AttendanceAnalytics>(`/attendance/analytics/student/${studentId}`, { period: "month" }).then((r) => r.data).catch(() => null),
      api.get<ReportCard[]>("/academics/report-cards", { studentId }).then((r) => (r.data ?? []).find((c) => c.status === "PUBLISHED") ?? null).catch(() => null),
      api.get<StudentGrade[]>("/academics/grades", { studentId }).then((r) => r.data ?? []).catch(() => []),
    ]).then(([a, c, g]) => {
      setAtt(a);
      setLatestCard(c);
      // keep only the latest grade per subject
      const bySubject = new Map<string, StudentGrade>();
      for (const gr of (g as StudentGrade[])) {
        if (!bySubject.has(gr.subjectId)) bySubject.set(gr.subjectId, gr);
      }
      setGrades(Array.from(bySubject.values()));
    }).finally(() => setLoading(false));
  }, [studentId]);

  if (loading)
    return (
      <div className="space-y-3 py-6">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    );

  const noData = !att && !latestCard && grades.length === 0;
  if (noData) return <EmptyState msg="No academic or attendance data on file yet." />;

  return (
    <div className="space-y-4">
      {/* Summary stats */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {att && (
          <>
            <StatCard label="Attendance Rate" value={`${att.attendanceRate}%`} sub={`This month · ${att.totalDays} days`} />
            <StatCard label="Absences" value={String(att.absentDays)} sub={`${att.lateDays} late`} color="#EF4444" />
          </>
        )}
        {latestCard && (
          <>
            <StatCard label="Overall Grade" value={latestCard.overallGrade ?? "—"} sub={latestCard.term} color="#F7DD7D" />
            <StatCard
              label="Class Rank"
              value={latestCard.rank != null ? `${latestCard.rank}${latestCard.totalStudents ? ` / ${latestCard.totalStudents}` : ""}` : "—"}
              sub={latestCard.academicYear}
              color="#8B5CF6"
            />
          </>
        )}
      </div>

      {/* Subject performance */}
      {grades.length > 0 && (
        <div className="rounded-2xl bg-white border border-zinc-200/70 p-4 sm:p-5">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020] mb-4">Subject Performance</h3>
          <div className="space-y-3.5">
            {grades.map((g) => {
              const color = gradeColor(g.percentage);
              return (
                <div key={g.id} className="space-y-1.5">
                  <div className="flex items-center justify-between body-font text-xs">
                    <span className="text-zinc-500">{g.subject.name}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-zinc-400">{g.percentage.toFixed(0)}%</span>
                      <span className="font-semibold text-[#1A1020] w-6 text-center">{gradeLabel(g.percentage)}</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-100">
                    <div className="h-1.5 rounded-full transition-all" style={{ width: `${g.percentage}%`, backgroundColor: color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Attendance breakdown */}
      {att && (
        <div className="rounded-xl bg-white border border-zinc-200/70 p-4">
          <p className="atlas-font text-sm font-black text-[#1A1020] mb-3">This Month&apos;s Attendance</p>
          <div className="flex gap-6 flex-wrap">
            {[
              { label: "Present", value: att.presentDays, color: "#10B981" },
              { label: "Late", value: att.lateDays, color: "#F59E0B" },
              { label: "Absent", value: att.absentDays, color: "#EF4444" },
              { label: "Excused", value: att.excusedDays, color: "#94A3B8" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-center gap-2 body-font text-sm">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                <span className="text-zinc-500">{label}</span>
                <span className="font-semibold text-[#1A1020]">{value}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 w-full rounded-full bg-zinc-100 h-2 overflow-hidden">
            <div className="h-2 rounded-full bg-[#406AAF] transition-all" style={{ width: `${att.attendanceRate}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}

// ── section ───────────────────────────────────────────────────────────────────

const TABS = ["Overview", "Attendance", "Academic"] as const;
type Tab = (typeof TABS)[number];

export default function StudentsSectionSketch({
  student,
}: {
  student?: { id?: string };
}) {
  const [activeTab, setActiveTab] = useState<Tab>("Overview");

  if (!student?.id) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1 bg-zinc-50 border border-zinc-200/70 rounded-2xl p-1 overflow-x-auto [scrollbar-width:none]">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`whitespace-nowrap shrink-0 px-4 py-2 rounded-xl text-sm font-medium body-font transition-all ${
              activeTab === tab
                ? "bg-white text-[#1A1020] shadow-sm"
                : "text-zinc-400 hover:text-zinc-600"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Overview" && <OverviewTab studentId={student.id} />}
      {activeTab === "Attendance" && <AttendanceTab studentId={student.id} />}
      {activeTab === "Academic" && <AcademicTab studentId={student.id} />}
    </div>
  );
}
