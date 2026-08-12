import {
  AlertTriangle,
  BriefcaseBusiness,
  GraduationCap,
  NotebookPen,
} from "lucide-react";
import type { DashboardStatsProps } from "./DashboardSketch";

export default function MetricCards({ stats, isLoading }: DashboardStatsProps) {
  const cards = [
    {
      label: "Enrolled Students",
      value: stats?.totalStudents?.toLocaleString() ?? "0",
      note: `${stats?.activeClasses ?? 0} active classes`,
      icon: GraduationCap,
      accent: "bg-[#406AAF]",
      iconStyle: "bg-[#EAF1FB] text-[#406AAF]",
    },
    {
      label: "Attendance Today",
      value: stats?.attendanceRate ?? "0%",
      note: `${stats?.todayPresent ?? 0} of ${stats?.todayTotal ?? 0} present`,
      icon: NotebookPen,
      accent: "bg-emerald-500",
      iconStyle: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Pending Approvals",
      value: stats?.pendingPermissions ?? "0",
      note: `${stats?.todayApprovedPermissions ?? 0} approved today`,
      icon: AlertTriangle,
      accent: "bg-amber-400",
      iconStyle: "bg-amber-50 text-amber-700",
    },
    {
      label: "Active Teachers",
      value: stats?.totalTeachers ?? "0",
      note:
        (stats?.totalTeachers ?? 0) > 0
          ? `1 per ${Math.round(
              (stats?.totalStudents ?? 0) / (stats?.totalTeachers ?? 1),
            )} students`
          : "No teachers recorded",
      icon: BriefcaseBusiness,
      accent: "bg-violet-500",
      iconStyle: "bg-violet-50 text-violet-700",
    },
  ];

  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <article
          key={card.label}
          className="relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="body-font text-xs font-medium text-zinc-500">
                {card.label}
              </p>
              <p className="atlas-font mt-2 text-3xl font-medium tracking-tight text-[#1A1020]">
                {isLoading ? "—" : card.value}
              </p>
              <p className="body-font mt-1 text-xs text-zinc-400">
                {isLoading ? "Loading current data…" : card.note}
              </p>
            </div>
            <div
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.iconStyle}`}
            >
                <card.icon size={18} strokeWidth={2.1} />
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
