"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, FileBarChart2, Loader2, Printer } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { TableSkeleton } from "@/components/ui/Skeletons";
import { useAuth } from "@/context/AuthContext";
import { getGrades, type Grade } from "@/lib/classrooms";
import {
  getClassroomAttendanceReport,
  type AttendanceBucket,
  type AttendanceReportPeriod,
  type ClassroomAttendanceReport,
} from "@/lib/school-entry";

const PERIOD_OPTIONS: { value: AttendanceReportPeriod; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "quarter", label: "This Quarter" },
  { value: "year", label: "This Year" },
  { value: "custom", label: "Custom Range" },
];

const DETAIL_COLS = [
  "",
  "Students",
  "Present",
  "Absent",
  "Late",
  "Excused",
  "Rate",
] as const;

function pct(n: number) {
  return `${n}%`;
}

function BucketCells({ b }: { b: AttendanceBucket }) {
  if (b.records === 0) {
    return (
      <>
        <td className="px-3 py-1.5 text-right text-zinc-500">{b.students}</td>
        <td className="px-3 py-1.5 text-center text-zinc-400" colSpan={5}>
          No records
        </td>
      </>
    );
  }
  return (
    <>
      <td className="px-3 py-1.5 text-right text-zinc-600">{b.students}</td>
      <td className="px-3 py-1.5 text-right text-zinc-600">{b.present}</td>
      <td className="px-3 py-1.5 text-right text-zinc-600">{b.absent}</td>
      <td className="px-3 py-1.5 text-right text-zinc-600">{b.late}</td>
      <td className="px-3 py-1.5 text-right text-zinc-600">{b.excused}</td>
      <td className="px-3 py-1.5 text-right font-semibold text-[#1A1020]">
        {pct(b.rate)}
      </td>
    </>
  );
}

export default function AttendanceReportGenerator() {
  const { user } = useAuth();

  const [period, setPeriod] = useState<AttendanceReportPeriod>("month");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [gradeId, setGradeId] = useState("");

  const [grades, setGrades] = useState<Grade[]>([]);
  const [report, setReport] = useState<ClassroomAttendanceReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getGrades()
      .then((res) =>
        setGrades(
          (res.items ?? [])
            .slice()
            .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)),
        ),
      )
      .catch(() => setGrades([]));
  }, []);

  const canGenerate = useMemo(() => {
    if (period !== "custom") return true;
    return !!startDate && !!endDate && startDate <= endDate;
  }, [period, startDate, endDate]);

  async function generate() {
    if (!canGenerate) {
      setError("Pick a valid start and end date.");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await getClassroomAttendanceReport({
        period,
        startDate: period === "custom" ? startDate : undefined,
        endDate: period === "custom" ? endDate : undefined,
        gradeId: gradeId || undefined,
      });
      setReport(data);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to generate the report.",
      );
      setReport(null);
    } finally {
      setIsLoading(false);
    }
  }

  const generatedOn = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const inputCls =
    "rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-zinc-700 outline-none focus:border-[#406AAF]";

  return (
    <div className="space-y-5">
      <div className="no-print space-y-3">
        <AcademicsSectionHeader
          title="Attendance Report"
          subtitle="Generate a printable attendance report for a time frame — per classroom, by gender and overall."
          breadcrumbs={["Attendance", "Reports"]}
        />
      </div>

      {/* Controls */}
      <SketchCard className="no-print bg-white border border-zinc-200/70 max-w-2xl">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[200px_1fr_1fr_auto] lg:items-end">
          <label className="body-font text-xs font-medium text-zinc-500">
            Time frame
            <select
              value={period}
              onChange={(e) =>
                setPeriod(e.target.value as AttendanceReportPeriod)
              }
              className={`mt-1 w-full cursor-pointer ${inputCls}`}
            >
              {PERIOD_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          {period === "custom" ? (
            <>
              <label className="body-font text-xs font-medium text-zinc-500">
                From
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={`mt-1 w-full ${inputCls}`}
                />
              </label>
              <label className="body-font text-xs font-medium text-zinc-500">
                To
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={`mt-1 w-full ${inputCls}`}
                />
              </label>
            </>
          ) : (
            <label className="body-font text-xs font-medium text-zinc-500 lg:col-span-2">
              Grade (optional)
              <select
                value={gradeId}
                onChange={(e) => setGradeId(e.target.value)}
                className={`mt-1 w-full cursor-pointer ${inputCls}`}
              >
                <option value="">All grades</option>
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            onClick={generate}
            disabled={isLoading || !canGenerate}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#426aaf] px-4 py-2 body-font text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <FileBarChart2 size={14} />
            )}
            {isLoading ? "Generating…" : "Generate"}
          </button>
        </div>

        {period === "custom" && (
          <div className="mt-3">
            <label className="body-font text-xs font-medium text-zinc-500">
              Grade (optional)
              <select
                value={gradeId}
                onChange={(e) => setGradeId(e.target.value)}
                className={`mt-1 w-full max-w-xs cursor-pointer ${inputCls}`}
              >
                <option value="">All grades</option>
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {error && (
          <p className="mt-3 body-font text-xs font-medium text-rose-600">
            {error}
          </p>
        )}
      </SketchCard>

      {isLoading ? (
        <SketchCard className="no-print bg-white border border-zinc-200/70">
          <TableSkeleton columns={4} minWidth="640px" />
        </SketchCard>
      ) : !report ? null : (
        <>
          <div className="no-print flex justify-end">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 body-font text-sm font-semibold text-zinc-600 transition hover:bg-zinc-50"
            >
              <Printer size={14} />
              Print / Save as PDF
            </button>
          </div>

          {/* ── Printable report ── */}
          <div
            id="attendance-report"
            className="rounded-2xl border border-zinc-200/80 bg-white p-6 sm:p-8"
          >
            {/* Letterhead */}
            <div className="flex items-start gap-4 border-b border-zinc-200 pb-5">
              {user?.schoolLogo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.schoolLogo}
                  alt={user.schoolName ?? "School logo"}
                  className="h-14 w-14 shrink-0 rounded-lg object-contain"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">
                  {user?.schoolName ?? "School"}
                </h1>
                <p className="body-font mt-0.5 text-sm font-semibold text-[#406AAF]">
                  Attendance Report
                </p>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  {report.period.label}
                </p>
              </div>
              <p className="body-font shrink-0 text-[11px] text-zinc-400">
                Generated {generatedOn}
              </p>
            </div>

            {report.classrooms.length === 0 ? (
              <p className="body-font py-10 text-center text-sm text-zinc-400">
                No active classrooms for this selection.
              </p>
            ) : (
              <>
                {/* Summary */}
                <section className="mt-6">
                  <h2 className="atlas-font text-sm font-black text-[#1A1020]">
                    Summary — attendance rate by classroom
                  </h2>
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full body-font text-sm" style={{ minWidth: "480px" }}>
                      <thead>
                        <tr className="border-b border-zinc-200 text-left text-zinc-500">
                          <th className="px-3 py-2 font-medium">Classroom</th>
                          <th className="px-3 py-2 text-right font-medium">Boys</th>
                          <th className="px-3 py-2 text-right font-medium">Girls</th>
                          <th className="px-3 py-2 text-right font-medium">Overall</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.classrooms.map((c) => (
                          <tr key={c.sectionId} className="border-b border-zinc-100">
                            <td className="px-3 py-1.5 font-semibold text-[#1A1020]">
                              {c.label}
                            </td>
                            <td className="px-3 py-1.5 text-right text-zinc-600">
                              {c.male.records === 0 ? "—" : pct(c.male.rate)}
                            </td>
                            <td className="px-3 py-1.5 text-right text-zinc-600">
                              {c.female.records === 0 ? "—" : pct(c.female.rate)}
                            </td>
                            <td className="px-3 py-1.5 text-right font-semibold text-[#1A1020]">
                              {c.overall.records === 0 ? "—" : pct(c.overall.rate)}
                            </td>
                          </tr>
                        ))}
                        <tr className="border-t-2 border-zinc-300">
                          <td className="px-3 py-2 font-black text-[#1A1020]">
                            All classrooms
                          </td>
                          <td className="px-3 py-2 text-right font-bold text-[#1A1020]">
                            {report.totals.male.records === 0
                              ? "—"
                              : pct(report.totals.male.rate)}
                          </td>
                          <td className="px-3 py-2 text-right font-bold text-[#1A1020]">
                            {report.totals.female.records === 0
                              ? "—"
                              : pct(report.totals.female.rate)}
                          </td>
                          <td className="px-3 py-2 text-right font-black text-[#1A1020]">
                            {report.totals.overall.records === 0
                              ? "—"
                              : pct(report.totals.overall.rate)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Detail per classroom */}
                <section className="mt-8 space-y-5">
                  <h2 className="atlas-font text-sm font-black text-[#1A1020]">
                    Breakdown by classroom
                  </h2>
                  {report.classrooms.map((c) => (
                    <div
                      key={c.sectionId}
                      className="overflow-x-auto rounded-xl border border-zinc-100"
                      style={{ breakInside: "avoid" }}
                    >
                      <div className="border-b border-zinc-100 bg-zinc-50 px-3 py-2">
                        <p className="body-font text-xs font-bold text-[#1A1020]">
                          {c.label}
                          <span className="ml-2 font-normal text-zinc-400">
                            {c.gradeName}
                          </span>
                        </p>
                      </div>
                      <table
                        className="w-full body-font text-xs"
                        style={{ minWidth: "520px" }}
                      >
                        <thead>
                          <tr className="text-left text-zinc-500">
                            {DETAIL_COLS.map((col, i) => (
                              <th
                                key={i}
                                className={`px-3 py-1.5 font-medium ${
                                  i === 0 ? "" : "text-right"
                                }`}
                              >
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-t border-zinc-100">
                            <td className="px-3 py-1.5 font-semibold text-[#1A1020]">
                              Overall
                            </td>
                            <BucketCells b={c.overall} />
                          </tr>
                          <tr className="border-t border-zinc-100">
                            <td className="px-3 py-1.5 text-zinc-500">Boys</td>
                            <BucketCells b={c.male} />
                          </tr>
                          <tr className="border-t border-zinc-100">
                            <td className="px-3 py-1.5 text-zinc-500">Girls</td>
                            <BucketCells b={c.female} />
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  ))}
                </section>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
