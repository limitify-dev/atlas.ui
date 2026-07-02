import { ArrowUpRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import SketchCard from "@/components/admin/common/SketchCard";
import type { DashboardStatsProps } from "./DashboardSketch";

export default function ComplianceWatchWidget({ stats, isLoading }: DashboardStatsProps) {
  const incidents = stats?.activeIncidents ?? 0;
  const pending = stats?.pendingPermissions ?? 0;

  const items = [
    pending > 0 && {
      label: `${pending} permission${pending !== 1 ? "s" : ""} awaiting approval`,
      risk: pending > 5 ? "High" : "Medium",
    },
    incidents > 0 && {
      label: `${incidents} active conduct incident${incidents !== 1 ? "s" : ""} open`,
      risk: incidents > 3 ? "High" : "Medium",
    },
  ].filter(Boolean) as { label: string; risk: string }[];

  const riskClass: Record<string, string> = {
    High:   "bg-rose-100 text-rose-700",
    Medium: "bg-amber-100 text-amber-700",
    Low:    "bg-emerald-100 text-emerald-700",
  };

  const allClear = !isLoading && items.length === 0;

  return (
    <SketchCard title="Compliance & Security" className="rounded-2xl bg-[#F8FAFD] p-4 shadow-none">
      <div className={`mb-3 flex items-center gap-2 rounded-xl px-3 py-2 ${allClear ? "bg-emerald-50" : "bg-amber-50"}`}>
        <ShieldCheck size={14} className={allClear ? "text-emerald-700" : "text-amber-600"} />
        <p className={`body-font text-xs ${allClear ? "text-emerald-700" : "text-amber-700"}`}>
          {isLoading
            ? "Loading compliance status…"
            : allClear
              ? "No compliance issues detected."
              : `${items.length} item${items.length !== 1 ? "s" : ""} require attention.`
          }
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2].map(i => <div key={i} className="h-12 rounded-xl bg-zinc-100 animate-pulse" />)}
        </div>
      ) : items.length > 0 ? (
        <div className="divide-y divide-zinc-200/80 rounded-xl bg-white/85 px-3">
          {items.map((item, idx) => (
            <article key={idx} className="py-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="body-font text-sm font-semibold text-[#1A1020]">{item.label}</p>
                <span className={`rounded-full px-2 py-1 body-font text-[11px] font-semibold ${riskClass[item.risk]}`}>
                  {item.risk}
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl bg-white/85 px-3 py-4 text-center">
          <p className="body-font text-sm text-zinc-400">Nothing to action.</p>
        </div>
      )}

      <Link
        href="/academics"
        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
      >
        <ArrowUpRight size={13} />
        Open Academics
      </Link>
    </SketchCard>
  );
}
