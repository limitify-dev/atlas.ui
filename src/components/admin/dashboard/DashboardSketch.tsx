'use client';

import MetricCards from "@/components/admin/dashboard/MetricCards";
import EventCalendarSketch from "@/components/admin/dashboard/EventCalendarSketch";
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
    <div className="min-h-full bg-[#F7F9FC]">
      <div className="grid items-start 2xl:grid-cols-[minmax(0,1fr)_320px]">
        <main className="min-w-0 space-y-4 p-4 sm:p-5 lg:p-6">
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="atlas-font mt-1 text-2xl font-black tracking-tight text-[#1A1020]">
                Today at a glance
              </h1>
              <p className="body-font mt-1 text-sm text-zinc-500">
                Attendance, approvals, finance, and staffing in one live view.
              </p>
            </div>
            <p className="body-font rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-500 shadow-sm">
              {new Date().toLocaleDateString("en-US", {
                weekday: "long",
                month: "short",
                day: "numeric",
              })}
            </p>
          </header>

          <MetricCards {...statsProps} />

          <section className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
            <SchoolHealthWidget {...statsProps} />
            <UrgentActionQueueWidget {...statsProps} />
          </section>

          <ModuleStatusWidget {...statsProps} />

          <section>
            <div className="mb-3">
              <h2 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
                People & governance
              </h2>
              <p className="body-font mt-1 text-xs text-zinc-500">
                Workforce capacity and items requiring oversight.
              </p>
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
              <WorkforceWidget {...statsProps} />
              <ComplianceWatchWidget {...statsProps} />
            </div>
          </section>
        </main>

        <aside className="hidden h-[calc(100vh-4rem)] flex-col gap-4 overflow-y-auto border-l border-zinc-200/70 bg-white/70 p-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden 2xl:sticky 2xl:top-0 2xl:flex">
          <EventCalendarSketch />
          <CommunityCardSketch />
        </aside>
      </div>
    </div>
  );
}
