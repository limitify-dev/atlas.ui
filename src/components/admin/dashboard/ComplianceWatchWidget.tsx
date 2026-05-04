import { ArrowUpRight, Eye, ShieldCheck } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";

const securityItems = [
  {
    action: "Role permission edited for Academic",
    actor: "Allan Gitau",
    time: "25 Apr 2026, 09:14",
    risk: "Medium",
  },
  {
    action: "Password reset for staff S-009",
    actor: "Allan Gitau",
    time: "24 Apr 2026, 11:33",
    risk: "Low",
  },
  {
    action: "Settings update - term dates",
    actor: "Margaret Otieno",
    time: "23 Apr 2026, 12:15",
    risk: "Medium",
  },
];

const riskClass: Record<string, string> = {
  High: "bg-rose-100 text-rose-700",
  Medium: "bg-amber-100 text-amber-700",
  Low: "bg-emerald-100 text-emerald-700",
};

export default function ComplianceWatchWidget() {
  return (
    <SketchCard title="Compliance & Security" className="rounded-2xl bg-[#F8FAFD] p-4 shadow-none">
      <div className="mb-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2">
        <ShieldCheck size={14} className="text-emerald-700" />
        <p className="body-font text-xs text-emerald-700">No critical anomalies in the last 24 hours.</p>
      </div>

      <div className="divide-y divide-zinc-200/80 rounded-xl bg-white/85 px-3">
        {securityItems.map((item, idx) => (
          <article key={idx} className="py-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="body-font text-sm font-semibold text-[#1A1020]">{item.action}</p>
              <span
                className={`rounded-full px-2 py-1 body-font text-[11px] font-semibold ${riskClass[item.risk]}`}
              >
                {item.risk}
              </span>
            </div>
            <p className="body-font mt-1 text-xs text-zinc-500">{item.actor} · {item.time}</p>
          </article>
        ))}
      </div>

      <button className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
        <Eye size={13} />
        Open full audit trail
        <ArrowUpRight size={13} />
      </button>
    </SketchCard>
  );
}
