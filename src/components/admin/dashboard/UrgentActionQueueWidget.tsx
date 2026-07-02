'use client';

import { AlertTriangle, ArrowUpRight, CalendarClock, CheckCircle2, Clock3 } from "lucide-react";
import Link from "next/link";
import SketchCard from "@/components/admin/common/SketchCard";
import type { DashboardStatsProps } from "./DashboardSketch";

function fmt(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function UrgentActionQueueWidget({ stats, isLoading }: DashboardStatsProps) {
  const pendingCount = stats?.pendingPermissions ?? 0;
  const permissions = stats?.recentPermissions ?? [];
  const pendingItems = permissions.filter(p => p.status === "PENDING");

  return (
    <SketchCard title="Urgent Action Queue" className="bg-transparent p-0 shadow-none">
      {/* Summary banner */}
      <div className={`mb-3 flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 ${
        pendingCount > 0 ? "bg-rose-50" : "bg-emerald-50"
      }`}>
        {pendingCount > 0
          ? <AlertTriangle size={14} className="text-rose-600" />
          : <CheckCircle2 size={14} className="text-emerald-600" />
        }
        <p className={`body-font text-xs ${pendingCount > 0 ? "text-rose-700" : "text-emerald-700"}`}>
          {isLoading
            ? "Loading…"
            : pendingCount > 0
              ? `${pendingCount} permission${pendingCount !== 1 ? "s" : ""} pending approval`
              : "No pending approvals — all clear"
          }
        </p>
      </div>

      {/* Permission items */}
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-16 rounded-xl bg-zinc-100 animate-pulse" />
          ))}
        </div>
      ) : pendingItems.length > 0 ? (
        <div className="divide-y divide-zinc-200/80 rounded-2xl bg-[#F8FAFD] px-3">
          {pendingItems.slice(0, 5).map(item => (
            <article key={item.id} className="py-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="body-font text-sm font-semibold text-[#1A1020]">
                    {item.studentName}
                  </p>
                  <p className="body-font mt-0.5 text-xs text-zinc-500 truncate max-w-xs">
                    {item.reason || item.permissionType}
                  </p>
                </div>
                <span className="rounded-full px-2 py-1 body-font text-[11px] font-semibold bg-amber-100 text-amber-700 shrink-0">
                  Pending
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5 body-font text-xs text-zinc-500">
                  <CalendarClock size={13} />
                  {fmt(item.fromDate)} – {fmt(item.toDate)}
                </div>
                <Link
                  href="/academics"
                  className="inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020]"
                >
                  Review <ArrowUpRight size={13} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : stats?.activeIncidents ? (
        <div className="divide-y divide-zinc-200/80 rounded-2xl bg-[#F8FAFD] px-3">
          <article className="py-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="body-font text-sm font-semibold text-[#1A1020]">
                  Active conduct incidents
                </p>
                <p className="body-font mt-0.5 text-xs text-zinc-500">
                  {stats.activeIncidents} incident{stats.activeIncidents !== 1 ? "s" : ""} require attention
                </p>
              </div>
              <span className="rounded-full px-2 py-1 body-font text-[11px] font-semibold bg-rose-100 text-rose-700 shrink-0">
                Active
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 body-font text-xs text-zinc-500">
                <Clock3 size={13} /> Requires review
              </div>
              <Link
                href="/academics/discipline"
                className="inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020]"
              >
                View <ArrowUpRight size={13} />
              </Link>
            </div>
          </article>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#F8FAFD] px-3 py-6 text-center">
          <p className="body-font text-sm text-zinc-400">No urgent items right now.</p>
        </div>
      )}
    </SketchCard>
  );
}
