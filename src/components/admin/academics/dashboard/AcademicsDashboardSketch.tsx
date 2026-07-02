"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  GraduationCap,
  ShieldAlert,
  Users,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { useAcademicsStats } from "@/hooks/useAcademicsStats";
import { getAtRiskStudents, type AtRiskStudent } from "@/lib/academics";
import { getTeacherStats, type TeacherStats } from "@/lib/teachers";

export default function AcademicsDashboardSketch() {
  const { attendance, conduct, students, isLoading } = useAcademicsStats();
  const [teachers, setTeachers] = useState<TeacherStats | null>(null);
  const [atRisk, setAtRisk] = useState<AtRiskStudent[]>([]);
  const [extraLoading, setExtraLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([getTeacherStats(), getAtRiskStudents(75)])
      .then(([teachersRes, atRiskRes]) => {
        if (teachersRes.status === "fulfilled") setTeachers(teachersRes.value);
        if (atRiskRes.status === "fulfilled")
          setAtRisk(atRiskRes.value.slice(0, 8));
      })
      .finally(() => setExtraLoading(false));
  }, []);

  const marked = attendance?.markedCount || 0;
  const pct = (n?: number) =>
    marked > 0 ? Math.round(((n ?? 0) / marked) * 100) : 0;
  const attendanceRate = marked > 0 ? pct(attendance?.present) : 0;

  const metrics = [
    {
      label: "Total Students",
      value: isLoading ? "—" : (students?.totalStudents ?? 0).toLocaleString(),
      note: `${isLoading ? "—" : (students?.activeStudents ?? 0)} active`,
      Icon: Users,
      iconBg: "#406AAF",
      iconFg: "#FFFFFF",
    },
    {
      label: "Attendance Today",
      value: isLoading ? "—" : marked > 0 ? `${attendanceRate}%` : "0",
      note: marked > 0 ? `${attendance?.markedCount} marked` : "Not marked yet",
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

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* At-risk students (real) */}
        <SketchCard title="At-Risk Students" className="h-full">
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

        {/* Attendance snapshot (real) */}
        <SketchCard title="Attendance Snapshot" className="h-full">
          {marked === 0 ? (
            <p className="body-font py-6 text-center text-xs text-zinc-400">
              No attendance has been marked today yet.
            </p>
          ) : (
            <div className="space-y-3">
              {[
                {
                  label: "Present",
                  value: pct(attendance?.present),
                  tone: "text-emerald-700",
                },
                {
                  label: "Late",
                  value: pct(attendance?.late),
                  tone: "text-amber-700",
                },
                {
                  label: "Absent",
                  value: pct(attendance?.absent),
                  tone: "text-rose-700",
                },
                {
                  label: "Excused",
                  value: pct(attendance?.excused),
                  tone: "text-indigo-700",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 p-3"
                >
                  <p className="text-xs uppercase tracking-wide text-zinc-500">
                    {item.label}
                  </p>
                  <p className={`mt-1 text-lg font-semibold ${item.tone}`}>
                    {isLoading ? "—" : `${item.value}%`}
                  </p>
                </div>
              ))}
            </div>
          )}
        </SketchCard>
      </section>

      {/* Discipline queue (real) */}
      <SketchCard title="Discipline Queue" className="h-full">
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
