import SketchCard from "@/components/admin/dashboard/SketchCard";
import { BellRing, BookOpenCheck, CircleDollarSign, Cog, ShieldAlert } from "lucide-react";

const feedItems = [
  {
    text: "Midterm grading window closes on Thursday",
    category: "Academic",
    timeAgo: "36m ago",
    Icon: BookOpenCheck,
    tone: "bg-sky-100 text-[#406AAF]",
  },
  {
    text: "Collection notices sent to 18 overdue accounts",
    category: "Finance",
    timeAgo: "1h ago",
    Icon: CircleDollarSign,
    tone: "bg-emerald-100 text-emerald-700",
  },
  {
    text: "Permission matrix changed for Academic role",
    category: "Security",
    timeAgo: "2h ago",
    Icon: ShieldAlert,
    tone: "bg-amber-100 text-amber-700",
  },
  {
    text: "System patch scheduled for 00:00 maintenance window",
    category: "System",
    timeAgo: "3h ago",
    Icon: Cog,
    tone: "bg-zinc-100 text-zinc-700",
  },
];

export default function NoticeBoardSketch() {
  return (
    <SketchCard title="Operations Feed" className="bg-transparent p-0 shadow-none">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="body-font text-sm text-zinc-500">
          High-impact events from academics, finance, and security.
        </p>
        <button className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8FAFD] px-2.5 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-100">
          <BellRing size={13} />
          Manage alerts
        </button>
      </div>

      <div className="divide-y divide-zinc-200/80 rounded-2xl bg-[#F8FAFD] px-3">
        {feedItems.map(({ text, category, timeAgo, Icon, tone }, idx) => (
          <article key={idx} className="grid grid-cols-[44px_1fr_auto] items-center gap-3 py-3">
            <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${tone}`}>
              <Icon size={17} strokeWidth={2.1} />
            </div>
            <div className="space-y-1">
              <p className="body-font text-sm text-[#1A1020]">{text}</p>
              <p className="body-font text-xs text-zinc-400">{category}</p>
            </div>
            <div className="rounded-full bg-white px-2 py-1 body-font text-[11px] text-zinc-500">
              {timeAgo}
            </div>
          </article>
        ))}
      </div>
    </SketchCard>
  );
}
