import SketchCard from "@/components/admin/common/SketchCard";
import type { DashboardStatsProps } from "./DashboardSketch";

export default function SchoolHealthWidget({ stats, isLoading }: DashboardStatsProps) {
  const schoolHealth = [
    {
      label: "Attendance (Today)",
      value: stats?.attendanceRate ?? "0%",
      trend: stats?.attendanceChange ?? null,
      color: "#406AAF",
    },
    {
      label: "Present Today",
      value: `${stats?.todayPresent ?? 0}/${stats?.todayTotal ?? 0}`,
      trend: null,
      color: "#2E8C6A",
    },
    {
      label: "Active Classes",
      value: String(stats?.activeClasses ?? 0),
      trend: null,
      color: "#427AB5",
    },
    {
      label: "Open Incidents",
      value: String(stats?.activeIncidents ?? 0),
      trend: null,
      color: "#B45309",
    },
  ];

  const week = stats?.weeklyChartData ?? [];

  return (
    <SketchCard title="School Health" className="rounded-2xl bg-[#F8FAFD] p-4 shadow-none">
      <div className="grid gap-2 sm:grid-cols-2">
        {schoolHealth.map((item) => (
          <div key={item.label} className="rounded-xl bg-white/85 p-3">
            <p className="body-font text-xs text-zinc-500">{item.label}</p>
            <div className="mt-1.5 flex items-end justify-between">
              <p className="atlas-font text-2xl font-black tracking-tight text-[#1A1020]">
                {isLoading ? "—" : item.value}
              </p>
              {item.trend ? (
                <span className="body-font text-xs font-semibold" style={{ color: item.color }}>
                  {item.trend}
                </span>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-zinc-200/80 pt-4">
        <p className="body-font text-xs font-semibold text-zinc-600">Attendance This Week</p>
        {isLoading ? (
          <p className="body-font mt-3 text-xs text-zinc-400">Loading…</p>
        ) : week.length === 0 ? (
          <p className="body-font mt-3 text-xs text-zinc-400">No attendance recorded this week yet.</p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {week.map((d) => (
              <div key={d.date}>
                <div className="mb-1 flex items-center justify-between body-font text-xs">
                  <span className="text-zinc-500">{d.day}</span>
                  <span className="font-semibold text-[#1A1020]">
                    {d.rate}%
                    <span className="ml-1 font-normal text-zinc-400">
                      ({d.present}/{d.total})
                    </span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white">
                  <div
                    className="h-2 rounded-full bg-[#406AAF]"
                    style={{ width: `${Math.min(Math.max(d.rate, 0), 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </SketchCard>
  );
}
