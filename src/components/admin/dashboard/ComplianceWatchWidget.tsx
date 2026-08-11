import { ArrowUpRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { DashboardStatsProps } from "./DashboardSketch";

export default function ComplianceWatchWidget({ stats, isLoading }: DashboardStatsProps) {
  const incidents = stats?.activeIncidents ?? 0;
  const pending = stats?.pendingPermissions ?? 0;
  const pendingPayments = stats?.pendingPaymentSubmissions ?? 0;

  const items = [
    pending > 0 && {
      label: `${pending} permission${pending !== 1 ? "s" : ""} awaiting approval`,
      risk: pending > 5 ? "High" : "Medium",
      href: "/academics/discipline",
    },
    incidents > 0 && {
      label: `${incidents} active conduct incident${incidents !== 1 ? "s" : ""} open`,
      risk: incidents > 3 ? "High" : "Medium",
      href: "/academics/discipline",
    },
    pendingPayments > 0 && {
      label: `${pendingPayments} payment submission${pendingPayments !== 1 ? "s" : ""} awaiting review`,
      risk: pendingPayments > 10 ? "High" : "Medium",
      href: "/finance/outstanding",
    },
  ].filter(Boolean) as { label: string; risk: string; href: string }[];

  const riskClass: Record<string, string> = {
    High:   "bg-rose-100 text-rose-700",
    Medium: "bg-amber-100 text-amber-700",
    Low:    "bg-emerald-100 text-emerald-700",
  };

  const allClear = !isLoading && items.length === 0;

  return (
    <section className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5">
      <h3 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
        Governance watch
      </h3>
      <p className="body-font mt-1 text-xs text-zinc-500">
        Exceptions across student conduct, approvals, and payments.
      </p>
      <div className={`mt-4 flex items-center gap-2 rounded-xl px-3 py-2 ${allClear ? "bg-emerald-50" : "bg-amber-50"}`}>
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
        <div className="mt-3 space-y-2">
          {[1, 2].map((item) => (
            <div key={item} className="h-12 animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
      ) : items.length > 0 ? (
        <div className="mt-3 divide-y divide-zinc-100 rounded-xl border border-zinc-100 bg-[#F9FAFC] px-3">
          {items.map((item) => (
            <article key={`${item.href}-${item.label}`} className="flex items-center justify-between gap-3 py-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="body-font text-sm font-semibold text-[#1A1020]">{item.label}</p>
                <span className={`rounded-full px-2 py-1 body-font text-[11px] font-semibold ${riskClass[item.risk]}`}>
                  {item.risk}
                </span>
              </div>
              <Link href={item.href} aria-label={`Review ${item.label}`} className="shrink-0 text-[#406AAF]">
                <ArrowUpRight size={15} />
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-3 rounded-xl border border-zinc-100 bg-[#F9FAFC] px-3 py-5 text-center">
          <p className="body-font text-sm text-zinc-500">No governance exceptions.</p>
        </div>
      )}
    </section>
  );
}
