'use client';

import { AlertTriangle, ArrowUpRight, CalendarClock, CircleAlert } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import { useDashboardStats } from "@/hooks/useDashboardStats";

type Priority = "critical" | "high" | "medium";

const priorityClass: Record<Priority, string> = {
  critical: "bg-rose-100 text-rose-700",
  high: "bg-amber-100 text-amber-700",
  medium: "bg-sky-100 text-sky-700",
};

// Static queue items (can be enhanced with API integration)
const staticQueue = [
  {
    id: "AQ-208",
    title: "Approve mid-term blueprint for S1-S6",
    area: "Academics",
    owner: "Academics Lead",
    due: "Due in 3 days",
    priority: "critical" as Priority,
  },
  {
    id: "FN-044",
    title: "Overdue fees above $300 (12 students)",
    area: "Finance",
    owner: "Finance Office",
    due: "Due today",
    priority: "high" as Priority,
  },
  {
    id: "HR-119",
    title: "2 teachers marked on leave, class coverage pending",
    area: "Staffing",
    owner: "HR + Timetabling",
    due: "Due tomorrow",
    priority: "high" as Priority,
  },
  {
    id: "SC-031",
    title: "Permission change pending secondary approval",
    area: "Compliance",
    owner: "System Admin",
    due: "Due in 2 days",
    priority: "medium" as Priority,
  },
];

const areaColorMap: Record<string, string> = {
  Academics: "text-[#406AAF]",
  Finance: "text-emerald-700",
  Staffing: "text-indigo-700",
  Compliance: "text-zinc-700",
};

export default function UrgentActionQueueWidget() {
  const { data: stats, isLoading } = useDashboardStats();

  const pendingCount = stats?.pendingPermissions || 0;

  return (
    <SketchCard title="Urgent Action Queue" className="bg-transparent p-0 shadow-none">
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-rose-50 px-3 py-2">
        <AlertTriangle size={14} className="text-rose-600" />
        <p className="body-font text-xs text-rose-700">
          {isLoading ? "Loading..." : `${pendingCount} ${pendingCount === 1 ? "task" : "tasks"} pending approval`}
        </p>
      </div>

      <div className="divide-y divide-zinc-200/80 rounded-2xl bg-[#F8FAFD] px-3">
        {staticQueue.map((item) => (
          <article key={item.id} className="py-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="body-font text-sm font-semibold text-[#1A1020]">
                  {item.title}
                </p>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  {item.id} · <span className={areaColorMap[item.area]}>{item.area}</span> · {item.owner}
                </p>
              </div>
              <span
                className={`rounded-full px-2 py-1 body-font text-[11px] font-semibold capitalize ${priorityClass[item.priority]}`}
              >
                {item.priority}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 body-font text-xs text-zinc-500">
                <CalendarClock size={13} />
                {item.due}
              </div>
              <button className="inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020]">
                Open
                <ArrowUpRight size={13} />
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-3 inline-flex items-center gap-1.5 body-font text-xs text-zinc-500">
        <CircleAlert size={13} className="text-amber-500" />
        Updated every 15 minutes
      </div>
    </SketchCard>
  );
}
