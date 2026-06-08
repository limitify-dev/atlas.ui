'use client';

import {
  AlertTriangle,
  BriefcaseBusiness,
  GraduationCap,
  NotebookPen,
} from "lucide-react";
import { useDashboardStats } from "@/hooks/useDashboardStats";

interface MetricCard {
  label: string;
  value: string | number;
  note: string;
  icon: React.ComponentType<any>;
  iconBg: string;
  iconFg: string;
}

function getMetricCards(stats: any): MetricCard[] {
  return [
    {
      label: "Enrolled Students",
      value: stats?.totalStudents?.toLocaleString() || "0",
      note: "+18 this month",
      icon: GraduationCap,
      iconBg: "#406AAF",
      iconFg: "#FFFFFF",
    },
    {
      label: "Attendance Today",
      value: stats?.attendanceRate || "0%",
      note: `${stats?.attendanceChange || "0%"} vs yesterday`,
      icon: NotebookPen,
      iconBg: "#F7DD7D",
      iconFg: "#1A1020",
    },
    {
      label: "Pending Approvals",
      value: stats?.pendingPermissions || "0",
      note: `${stats?.todayApprovedPermissions || 0} approved today`,
      icon: AlertTriangle,
      iconBg: "#FFE8BE",
      iconFg: "#8A4B00",
    },
    {
      label: "Active Staff",
      value: stats?.totalTeachers || "0",
      note: `${stats?.activeIncidents || 0} incidents`,
      icon: BriefcaseBusiness,
      iconBg: "#427AB5",
      iconFg: "#FFFFFF",
    },
  ];
}

export default function MetricCards() {
  const { data: stats, isLoading } = useDashboardStats();
  const cards = getMetricCards(stats);

  return (
    <section className="overflow-hidden rounded-3xl bg-linear-to-b from-white to-[#F7FAFF]">
      <div className="grid sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card, idx) => (
          <div
            key={card.label}
            className={[
              "p-4 sm:p-5",
              idx < 2 ? "sm:border-b sm:border-zinc-200/80 xl:border-b-0" : "",
              idx < 3 ? "xl:border-r xl:border-zinc-200/80" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <p className="body-font text-sm text-zinc-500">{card.label}</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div>
                <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
                  {isLoading ? "—" : card.value}
                </p>
                <p className="body-font mt-1 text-xs text-zinc-400">
                  {card.note}
                </p>
              </div>
              <div
                className="inline-flex h-10 w-10 items-center justify-center rounded-full"
                style={{ backgroundColor: card.iconBg, color: card.iconFg }}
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
