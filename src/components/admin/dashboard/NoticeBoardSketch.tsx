import SketchCard from "@/components/admin/dashboard/SketchCard";
import { BellRing, CalendarCheck, ShieldCheck, UserCheck } from "lucide-react";
import type { DashboardStatsProps } from "./DashboardSketch";

function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

type FeedItem = {
  id: string;
  text: string;
  category: string;
  createdAt: string;
  Icon: React.ElementType;
  tone: string;
};

export default function NoticeBoardSketch({ stats, isLoading }: DashboardStatsProps) {
  const permissionItems: FeedItem[] = (stats?.recentPermissions ?? []).map((p) => ({
    id: `perm-${p.id}`,
    text: `${p.studentName} · ${p.permissionType || "permission"} ${(p.status || "").toLowerCase()}`,
    category: "Permissions",
    createdAt: p.createdAt,
    Icon: ShieldCheck,
    tone: "bg-amber-100 text-amber-700",
  }));

  const attendanceItems: FeedItem[] = (stats?.recentAttendance ?? []).map((a) => ({
    id: `att-${a.id}`,
    text: `${a.studentName} marked ${(a.status || "").toLowerCase()}${a.grade ? ` · ${a.grade}${a.section ? " " + a.section : ""}` : ""}`,
    category: "Attendance",
    createdAt: a.createdAt || a.checkInTime,
    Icon: a.status?.toUpperCase() === "PRESENT" ? CalendarCheck : UserCheck,
    tone:
      a.status?.toUpperCase() === "PRESENT"
        ? "bg-emerald-100 text-emerald-700"
        : "bg-sky-100 text-[#406AAF]",
  }));

  const feedItems = [...permissionItems, ...attendanceItems]
    .filter((i) => i.createdAt)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);

  return (
    <SketchCard title="Recent Activity" className="bg-transparent p-0 shadow-none">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="body-font text-sm text-zinc-500">
          Latest attendance marks and permission requests across the school.
        </p>
        <button className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8FAFD] px-2.5 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-100">
          <BellRing size={13} />
          Manage alerts
        </button>
      </div>

      <div className="divide-y divide-zinc-200/80 rounded-2xl bg-[#F8FAFD] px-3">
        {isLoading ? (
          <p className="body-font py-6 text-center text-sm text-zinc-400">Loading activity…</p>
        ) : feedItems.length === 0 ? (
          <p className="body-font py-6 text-center text-sm text-zinc-400">
            No recent activity yet.
          </p>
        ) : (
          feedItems.map(({ id, text, category, createdAt, Icon, tone }) => (
            <article key={id} className="grid grid-cols-[44px_1fr_auto] items-center gap-3 py-3">
              <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${tone}`}>
                <Icon size={17} strokeWidth={2.1} />
              </div>
              <div className="space-y-1 min-w-0">
                <p className="body-font text-sm text-[#1A1020] capitalize truncate">{text}</p>
                <p className="body-font text-xs text-zinc-400">{category}</p>
              </div>
              <div className="rounded-full bg-white px-2 py-1 body-font text-[11px] text-zinc-500">
                {timeAgo(createdAt)}
              </div>
            </article>
          ))
        )}
      </div>
    </SketchCard>
  );
}
