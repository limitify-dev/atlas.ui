"use client";

import {
  ArrowUpRight,
  BookOpen,
  CalendarCheck,
  CircleDollarSign,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { hasModule } from "@/lib/modules";
import type { GatedModule } from "@/types/auth";
import type { DashboardStatsProps } from "./DashboardSketch";

export default function ModuleStatusWidget({ stats, isLoading }: DashboardStatsProps) {
  const { user } = useAuth();
  const pending = stats?.pendingPermissions ?? 0;
  const incidents = stats?.activeIncidents ?? 0;
  const openInvoices = stats?.openInvoices ?? 0;
  const pendingPayments = stats?.pendingPaymentSubmissions ?? 0;

  const academicsStatus =
    pending > 5 || incidents > 3 ? "Needs attention"
    : pending > 0 || incidents > 0 ? "In progress"
    : "Stable";

  const academicsTone =
    academicsStatus === "Needs attention" ? "text-amber-700 bg-amber-100"
    : academicsStatus === "In progress"   ? "text-sky-700 bg-sky-100"
    : "text-emerald-700 bg-emerald-100";

  const modules: Array<{
    label: string;
    href: string;
    Icon: typeof BookOpen;
    status: string;
    tone: string;
    kpiA: string;
    kpiB: string;
    moduleKey?: GatedModule;
  }> = [
    {
      label: "Academics",
      href: "/academics",
      Icon: BookOpen,
      moduleKey: "academics",
      status: isLoading ? "Loading…" : academicsStatus,
      tone: isLoading ? "text-zinc-500 bg-zinc-100" : academicsTone,
      kpiA: isLoading ? "—" : `${pending} pending permission${pending !== 1 ? "s" : ""}`,
      kpiB: isLoading ? "—" : `${incidents} active conduct incident${incidents !== 1 ? "s" : ""}`,
    },
    {
      label: "Attendance",
      href: "/attendance",
      Icon: CalendarCheck,
      moduleKey: "attendance",
      status: isLoading ? "Loading…" : "Live",
      tone: isLoading ? "text-zinc-500 bg-zinc-100" : "text-emerald-700 bg-emerald-100",
      kpiA: isLoading
        ? "—"
        : `${stats?.todayPresent ?? 0} / ${stats?.todayTotal ?? 0} on campus today`,
      kpiB: isLoading ? "—" : `${stats?.attendanceRate ?? "0%"} attendance rate`,
    },
    {
      label: "Finance",
      href: "/finance/outstanding",
      Icon: CircleDollarSign,
      moduleKey: "finance",
      status:
        isLoading
          ? "Loading…"
          : pendingPayments > 0
            ? "Review needed"
            : "Current",
      tone:
        isLoading
          ? "text-zinc-500 bg-zinc-100"
          : pendingPayments > 0
            ? "text-amber-700 bg-amber-100"
            : "text-emerald-700 bg-emerald-100",
      kpiA: isLoading ? "—" : `${openInvoices} open invoice${openInvoices !== 1 ? "s" : ""}`,
      kpiB: isLoading
        ? "—"
        : `${pendingPayments} payment${pendingPayments !== 1 ? "s" : ""} awaiting review`,
    },
    {
      label: "Workforce",
      href: "/teachers",
      Icon: UsersRound,
      status: "Active",
      tone: "text-sky-700 bg-sky-100",
      kpiA: isLoading
        ? "—"
        : `${stats?.totalTeachers ?? 0} active teacher${stats?.totalTeachers === 1 ? "" : "s"}`,
      kpiB: isLoading
        ? "—"
        : `${stats?.activeClasses ?? 0} active class${stats?.activeClasses === 1 ? "" : "es"}`,
    },
  ];

  return (
    <section className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5">
      <h2 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
        Operational modules
      </h2>
      <p className="body-font mt-1 text-xs text-zinc-500">
        A live pulse across the areas that keep the school moving.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {modules
          .filter((item) => !item.moduleKey || hasModule(user, item.moduleKey))
          .map((item) => (
          <article key={item.label} className="rounded-xl border border-zinc-100 bg-[#F9FAFC] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#406AAF] shadow-sm">
                <item.Icon size={16} />
              </span>
              <span className={`rounded-full px-2 py-1 body-font text-[11px] font-semibold ${item.tone}`}>
                {item.status}
              </span>
            </div>
            <p className="atlas-font mt-4 text-sm font-black text-[#1A1020]">{item.label}</p>
            <p className="body-font mt-2 text-xs text-zinc-500">{item.kpiA}</p>
            <p className="body-font mt-0.5 text-xs text-zinc-500">{item.kpiB}</p>
            <Link
              href={item.href}
              className="mt-4 inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020]"
            >
              View details
              <ArrowUpRight size={12} />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
