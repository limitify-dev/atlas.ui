import { CalendarCheck2, Clock3, UserMinus } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import type { DashboardStatsProps } from "./DashboardSketch";

export default function WorkforceWidget({ stats, isLoading }: DashboardStatsProps) {
  const workforce = [
    { label: "Total Teachers", value: stats?.totalTeachers?.toString() ?? "0", note: "Active", Icon: CalendarCheck2, tone: "text-[#406AAF]" },
    { label: "Teachers On Leave", value: "—", note: "Unavailable", Icon: UserMinus, tone: "text-amber-700" },
    { label: "Active Incidents", value: String(stats?.activeIncidents ?? 0), note: "Conduct", Icon: Clock3, tone: "text-rose-600" },
  ];

  return (
    <SketchCard title="Workforce Status" className="rounded-2xl bg-[#F8FAFD] p-4 shadow-none">
      <div className="grid gap-2 sm:grid-cols-3">
        {workforce.map(({ label, value, note, Icon, tone }) => (
          <div key={label} className="rounded-xl bg-white/85 p-3">
            <div className="mb-1 flex items-center justify-between">
              <p className="body-font text-xs text-zinc-500">{label}</p>
              <Icon size={14} className={tone} />
            </div>
            <p className={`atlas-font text-2xl font-black tracking-tight ${tone}`}>
              {isLoading ? "—" : value}
            </p>
            <p className="body-font mt-1 text-xs text-zinc-400">{note}</p>
          </div>
        ))}
      </div>
    </SketchCard>
  );
}
