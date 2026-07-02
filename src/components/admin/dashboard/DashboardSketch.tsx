'use client';

import MetricCards from "@/components/admin/dashboard/MetricCards";
import EventCalendarSketch from "@/components/admin/dashboard/EventCalendarSketch";
import NoticeBoardSketch from "@/components/admin/dashboard/NoticeBoardSketch";
import CommunityCardSketch from "@/components/admin/dashboard/CommunityCardSketch";
import UrgentActionQueueWidget from "@/components/admin/dashboard/UrgentActionQueueWidget";
import SchoolHealthWidget from "@/components/admin/dashboard/SchoolHealthWidget";
import WorkforceWidget from "@/components/admin/dashboard/WorkforceWidget";
import ComplianceWatchWidget from "@/components/admin/dashboard/ComplianceWatchWidget";
import ModuleStatusWidget from "@/components/admin/dashboard/ModuleStatusWidget";
import { useDashboardStats } from "@/hooks/useDashboardStats";
import type { DashboardStats } from "@/lib/dashboard";

export type DashboardStatsProps = {
  stats: DashboardStats | null;
  isLoading: boolean;
};

export default function DashboardSketch() {
  // Single fetch — passed as props to every child so nothing re-fetches
  const { data: stats, isLoading } = useDashboardStats();
  const statsProps: DashboardStatsProps = { stats, isLoading };

  return (
    <div className="flex items-start">
      <div className="min-w-0 flex-1 space-y-6 sm:p-4">
        <MetricCards {...statsProps} />

        <section className="rounded-3xl bg-white px-4 py-5 sm:px-6">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-zinc-200/80 pb-3">
            <div>
              <h2 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
                Priority Operations
              </h2>
              <p className="body-font mt-1 text-xs text-zinc-500">
                Immediate workload and school health signals.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <UrgentActionQueueWidget {...statsProps} />
            <div className="grid gap-5 xl:grid-cols-2">
              <SchoolHealthWidget {...statsProps} />
              <ModuleStatusWidget {...statsProps} />
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-white px-4 py-5 sm:px-6">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-zinc-200/80 pb-3">
            <div>
              <h2 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
                People & Governance
              </h2>
              <p className="body-font mt-1 text-xs text-zinc-500">
                Staffing readiness, security posture, and activity stream.
              </p>
            </div>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <WorkforceWidget {...statsProps} />
            <ComplianceWatchWidget {...statsProps} />
          </div>

          <div className="mt-5 border-t border-zinc-200/80 pt-5">
            <NoticeBoardSketch {...statsProps} />
          </div>
        </section>
      </div>

      <aside className="hidden xl:flex xl:flex-col w-87.5 shrink-0 sticky top-0 h-[calc(100vh-4rem)] justify-start gap-4 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden bg-[#F8FAFD] p-4 border-l border-zinc-100">
        <EventCalendarSketch />
        <CommunityCardSketch />
      </aside>
    </div>
  );
}
