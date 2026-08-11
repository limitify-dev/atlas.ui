'use client';

import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
} from "lucide-react";
import Link from "next/link";
import type { DashboardStatsProps } from "./DashboardSketch";

function fmt(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function UrgentActionQueueWidget({ stats, isLoading }: DashboardStatsProps) {
  const pendingCount = stats?.pendingPermissions ?? 0;
  const permissions = stats?.recentPermissions ?? [];
  const pendingItems = permissions.filter((permission) => permission.status === "PENDING");
  const activeIncidents = stats?.activeIncidents ?? 0;
  const urgentCount = pendingCount + activeIncidents;

  return (
    <section className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="body-font text-xs font-semibold uppercase tracking-[0.12em] text-[#427AB5]">
            Action queue
          </p>
          <h2 className="atlas-font mt-1 text-lg font-black text-[#1A1020]">
            Needs attention
          </h2>
          <p className="body-font mt-1 text-xs text-zinc-500">
            Approvals and incidents requiring review.
          </p>
        </div>
        <span
          className={`body-font rounded-full px-2.5 py-1 text-xs font-semibold ${
            urgentCount > 0
              ? "bg-amber-100 text-amber-700"
              : "bg-emerald-100 text-emerald-700"
          }`}
        >
          {isLoading ? "—" : urgentCount}
        </span>
      </div>

      {isLoading ? (
        <div className="mt-5 space-y-2">
          {[1, 2].map((item) => (
            <div key={item} className="h-20 animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
      ) : urgentCount === 0 ? (
        <div className="mt-5 flex min-h-44 flex-col items-center justify-center px-5 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm">
            <CheckCircle2 size={20} />
          </span>
          <p className="atlas-font mt-3 text-base font-black text-[#1A1020]">
            You&apos;re all caught up
          </p>
          <p className="body-font mt-1 max-w-56 text-xs leading-5 text-zinc-500">
            No pending approvals or active conduct incidents right now.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-2">
          {pendingItems.slice(0, 3).map((item) => (
            <article key={item.id} className="rounded-xl border border-zinc-100 bg-[#F9FAFC] p-3">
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
                  href="/academics/discipline"
                  className="inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020]"
                >
                  Review <ArrowUpRight size={13} />
                </Link>
              </div>
            </article>
          ))}
          {activeIncidents > 0 ? (
            <article className="rounded-xl border border-rose-100 bg-rose-50/60 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="body-font text-sm font-semibold text-[#1A1020]">
                  Active conduct incidents
                </p>
                <p className="body-font mt-0.5 text-xs text-zinc-500">
                    {activeIncidents} incident{activeIncidents !== 1 ? "s" : ""} require attention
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
          ) : null}
          {pendingCount > pendingItems.slice(0, 3).length ? (
            <Link
              href="/academics/discipline"
              className="body-font inline-flex items-center gap-1 px-1 pt-1 text-xs font-semibold text-[#406AAF]"
            >
              View all {pendingCount} approvals <ArrowUpRight size={13} />
            </Link>
          ) : null}
        </div>
      )}
    </section>
  );
}
