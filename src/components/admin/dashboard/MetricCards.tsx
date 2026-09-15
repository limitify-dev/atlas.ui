"use client";

import {
  AlertTriangle,
  DoorOpen,
  GraduationCap,
  NotebookPen,
  UserX,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAnyModule } from "@/lib/modules";
import type { GatedModule } from "@/types/auth";
import type { DashboardStatsProps } from "./DashboardSketch";

// Tailwind needs these class strings to appear literally in the source.
const XL_COLS: Record<number, string> = {
  1: "xl:grid-cols-1",
  2: "xl:grid-cols-2",
  3: "xl:grid-cols-3",
  4: "xl:grid-cols-4",
};

export default function MetricCards({ stats, isLoading }: DashboardStatsProps) {
  const { user } = useAuth();

  const cards: {
    label: string;
    value: string | number;
    note: string;
    icon: typeof GraduationCap;
    iconStyle: string;
    /** Hidden unless the tenant has at least one of these modules. */
    modules?: GatedModule[];
    /** Extra visibility check (return false to hide). */
    show?: boolean;
  }[] = [
    {
      label: "Enrolled Students",
      value: stats?.totalStudents?.toLocaleString() ?? "0",
      note: `${stats?.activeClasses ?? 0} active classes`,
      icon: GraduationCap,
      iconStyle: "bg-[#EAF1FB] text-[#406AAF]",
    },
    {
      label: "Attendance Today",
      value: stats?.attendanceRate ?? "0%",
      note: `${stats?.todayPresent ?? 0} of ${stats?.todayTotal ?? 0} present`,
      icon: NotebookPen,
      iconStyle: "bg-emerald-50 text-emerald-700",
      modules: ["attendance"],
    },
    {
      label: "Checked In",
      value: stats?.onCampusNow ?? 0,
      note: `${stats?.todayPresent ?? 0} checked in today`,
      icon: DoorOpen,
      iconStyle: "bg-sky-50 text-sky-700",
      modules: ["attendance"],
    },
    {
      label: "Chronic Absentees",
      value: stats?.chronicAbsentees ?? 0,
      note:
        (stats?.chronicWindowDays ?? 0) >= 5
          ? `< 80% over ${stats?.chronicWindowDays} school days`
          : "Not enough data yet",
      icon: UserX,
      iconStyle: "bg-rose-50 text-rose-700",
      modules: ["attendance"],
      show: (stats?.chronicWindowDays ?? 0) >= 5,
    },
    {
      label: "Pending Approvals",
      value: stats?.pendingPermissions ?? "0",
      note: `${stats?.todayApprovedPermissions ?? 0} approved today`,
      icon: AlertTriangle,
      iconStyle: "bg-amber-50 text-amber-700",
      modules: ["academics"],
    },
  ];

  const visible = cards.filter(
    (c) =>
      c.show !== false && (!c.modules || hasAnyModule(user, c.modules)),
  );
  const cols = XL_COLS[Math.min(visible.length, 4)] ?? "xl:grid-cols-4";

  return (
    <section className="overflow-hidden rounded-3xl bg-linear-to-b from-white to-[#F7FAFF]">
      <div className={`grid gap-px bg-zinc-200/70 sm:grid-cols-2 ${cols}`}>
        {visible.map((card) => (
          <div
            key={card.label}
            className="bg-linear-to-b from-white to-[#F7FAFF] p-4 sm:p-5"
          >
            <p className="body-font text-sm text-zinc-500">{card.label}</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div>
                <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
                  {isLoading ? "—" : card.value}
                </p>
                <p className="body-font mt-1 text-xs text-zinc-400">
                  {isLoading ? "Loading current data…" : card.note}
                </p>
              </div>
              <div
                className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${card.iconStyle}`}
              >
                <card.icon size={18} strokeWidth={2.1} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
