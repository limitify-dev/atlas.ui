import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import SketchCard from "@/components/admin/common/SketchCard";
import type { DashboardStatsProps } from "./DashboardSketch";

export default function ModuleStatusWidget({ stats, isLoading }: DashboardStatsProps) {
  const pending = stats?.pendingPermissions ?? 0;
  const incidents = stats?.activeIncidents ?? 0;
  const attendanceRate = stats?.attendanceRate ?? "—";

  const academicsStatus =
    pending > 5 || incidents > 3 ? "Needs attention"
    : pending > 0 || incidents > 0 ? "In progress"
    : "Stable";

  const academicsTone =
    academicsStatus === "Needs attention" ? "text-amber-700 bg-amber-100"
    : academicsStatus === "In progress"   ? "text-sky-700 bg-sky-100"
    : "text-emerald-700 bg-emerald-100";

  const modules = [
    {
      label: "Academics",
      href: "/academics",
      status: isLoading ? "Loading…" : academicsStatus,
      tone: isLoading ? "text-zinc-500 bg-zinc-100" : academicsTone,
      kpiA: isLoading ? "—" : `${pending} pending permission${pending !== 1 ? "s" : ""}`,
      kpiB: isLoading ? "—" : `${incidents} active conduct incident${incidents !== 1 ? "s" : ""}`,
    },
    {
      label: "Finance",
      href: "/finance",
      status: "Active",
      tone: "text-emerald-700 bg-emerald-100",
      kpiA: isLoading ? "—" : `Attendance today: ${attendanceRate}`,
      kpiB: "Review fee collections",
    },
  ];

  return (
    <SketchCard className="rounded-2xl bg-[#F8FAFD] p-4 shadow-none">
      <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">Module Status</h3>
      <p className="body-font mt-1 text-xs text-zinc-500">
        Live summary across active modules.
      </p>

      <div className="mt-4 divide-y divide-zinc-200/80 rounded-xl bg-white/85 px-3">
        {modules.map((item) => (
          <article key={item.label} className="py-3">
            <div className="flex items-center justify-between gap-2">
              <p className="atlas-font text-sm font-black text-[#1A1020]">{item.label}</p>
              <span className={`rounded-full px-2 py-1 body-font text-[11px] font-semibold ${item.tone}`}>
                {item.status}
              </span>
            </div>
            <p className="body-font mt-2 text-xs text-zinc-500">{item.kpiA}</p>
            <p className="body-font text-xs text-zinc-500">{item.kpiB}</p>
            <Link
              href={item.href}
              className="mt-2 inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020]"
            >
              Open module
              <ArrowUpRight size={12} />
            </Link>
          </article>
        ))}
      </div>
    </SketchCard>
  );
}
