'use client';

import { CalendarCheck2, Clock3, UserMinus } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import { useDashboardStats } from "@/hooks/useDashboardStats";

const conflictRows = [
  { className: "S3 Physics", issue: "No replacement assigned", owner: "Timetabling" },
  { className: "S2 Math Support", issue: "Period overlap", owner: "Academics Ops" },
  { className: "S5 Practical Lab", issue: "Room + teacher conflict", owner: "Operations" },
];

export default function WorkforceWidget() {
  const { data: stats, isLoading } = useDashboardStats();

  const workforce = [
    { label: "Teachers On Leave", value: "4", note: "2 need class cover", Icon: UserMinus, tone: "text-amber-700" },
    { label: "Workload Conflicts", value: "3", note: "Across sciences + math", Icon: Clock3, tone: "text-rose-600" },
    { label: "Total Teachers", value: stats?.totalTeachers?.toString() || "0", note: "Active", Icon: CalendarCheck2, tone: "text-[#406AAF]" },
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
              {isLoading && label === "Total Teachers" ? "—" : value}
            </p>
            <p className="body-font mt-1 text-xs text-zinc-400">{note}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-zinc-200/80 pt-4">
        <p className="body-font text-xs font-semibold text-zinc-600">Current Conflict Alerts</p>
        <div className="mt-2 divide-y divide-zinc-200/80 rounded-xl bg-white/85 px-3">
          {conflictRows.map((item) => (
            <article key={item.className} className="py-2.5">
              <p className="body-font text-xs font-semibold text-[#1A1020]">{item.className}</p>
              <p className="body-font mt-0.5 text-[11px] text-zinc-500">{item.issue}</p>
              <p className="body-font mt-1 text-[11px] text-[#406AAF]">Owner: {item.owner}</p>
            </article>
          ))}
        </div>
      </div>
    </SketchCard>
  );
}
