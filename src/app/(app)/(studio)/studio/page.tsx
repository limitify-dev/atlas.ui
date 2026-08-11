"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  CreditCard,
  TrendingUp,
  AlertTriangle,
  UserCheck,
  GraduationCap,
  Briefcase,
  Users,
  UserRound,
  ShieldCheck,
  BarChart3,
} from "lucide-react";
import { api } from "@/lib/api";

interface Stats {
  tenants: { total: number; active: number; trial: number; suspended: number };
  users: {
    total: number;
    admins: number;
    teachers: number;
    staff: number;
    parents: number;
    students: number;
  };
  devices: { total: number; active: number };
}

interface Metric {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  accent: string;
}

export default function StudioOverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    api
      .get<Stats>("/platform-analytics/stats")
      .then((r) => setStats(r.data))
      .catch(() => setLoadError(true));
  }, []);

  const metrics: Metric[] = [
    {
      label: "Total Tenants",
      value: stats?.tenants.total ?? "—",
      sub: `${stats?.tenants.active ?? 0} active · ${stats?.tenants.trial ?? 0} trial`,
      icon: Building2,
      accent: "#7BA7D4",
    },
    {
      label: "Login Accounts",
      value: stats?.users.total ?? "—",
      sub: "admins, teachers & staff",
      icon: TrendingUp,
      accent: "#6EBF8B",
    },
    {
      label: "Suspended",
      value: stats?.tenants.suspended ?? "—",
      sub: "tenants currently suspended",
      icon: AlertTriangle,
      accent: "#E07B7B",
    },
  ];

  const people: Metric[] = [
    { label: "Teachers", value: stats?.users.teachers ?? "—", icon: GraduationCap, accent: "#7BA7D4" },
    { label: "Staff", value: stats?.users.staff ?? "—", icon: Briefcase, accent: "#6EBF8B" },
    { label: "Parents", value: stats?.users.parents ?? "—", icon: Users, accent: "#A78FD4" },
    { label: "Students", value: stats?.users.students ?? "—", icon: UserRound, accent: "#E4A95C" },
    { label: "Admins", value: stats?.users.admins ?? "—", icon: ShieldCheck, accent: "#D47B9A" },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="atlas-font text-xl font-black text-[#1A1020] tracking-tight">
          Overview
        </h1>
        <p className="body-font text-sm text-zinc-400 mt-0.5">
          Platform health at a glance.
        </p>
      </div>

      {loadError && (
        <div className="flex items-center gap-3 rounded-xl bg-rose-50 border border-rose-100 px-4 py-3">
          <AlertTriangle size={14} className="text-rose-600 shrink-0" />
          <p className="body-font text-xs text-rose-700 font-medium">
            Couldn't load platform stats. Try refreshing.
          </p>
        </div>
      )}

      {/* Metric grid */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.label}
              className="bg-white rounded-xl border border-zinc-100 p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="body-font text-xs text-zinc-400 font-medium">
                  {m.label}
                </span>
                <span
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `${m.accent}18`, color: m.accent }}
                >
                  <Icon size={13} strokeWidth={2} />
                </span>
              </div>
              <p className="atlas-font text-2xl font-black text-[#1A1020] leading-none">
                {m.value}
              </p>
              {m.sub && (
                <p className="body-font text-[11px] text-zinc-400 mt-1.5">
                  {m.sub}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* People breakdown — compact, one card */}
      <div className="bg-white rounded-xl border border-zinc-100 p-4">
        <p className="body-font text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-3">
          People by role
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {people.map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.label} className="flex items-center gap-2">
                <span
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md shrink-0"
                  style={{ backgroundColor: `${m.accent}18`, color: m.accent }}
                >
                  <Icon size={11} strokeWidth={2} />
                </span>
                <span className="body-font text-sm font-black text-[#1A1020]">{m.value}</span>
                <span className="body-font text-xs text-zinc-400">{m.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          {
            label: "Manage Tenants",
            href: "/studio/tenants",
            icon: Building2,
            desc: "View and manage all schools",
          },
          {
            label: "Analytics",
            href: "/studio/analytics",
            icon: BarChart3,
            desc: "Growth, revenue & platform health",
          },
          {
            label: "Billing Records",
            href: "/studio/billing",
            icon: CreditCard,
            desc: "Track billing periods and payments",
          },
          {
            label: "Admin Approvals",
            href: "/studio/approvals",
            icon: UserCheck,
            desc: "Review pending account requests",
          },
        ].map((link) => {
          const Icon = link.icon;
          return (
            <a
              key={link.href}
              href={link.href}
              className="group bg-white border border-zinc-100 rounded-xl p-4 hover:border-zinc-200 hover:shadow-sm transition-all"
            >
              <Icon
                size={16}
                className="text-zinc-300 group-hover:text-[#7BA7D4] transition-colors mb-3"
                strokeWidth={1.8}
              />
              <p className="body-font text-sm font-semibold text-[#1A1020]">
                {link.label}
              </p>
              <p className="body-font text-xs text-zinc-400 mt-0.5">
                {link.desc}
              </p>
            </a>
          );
        })}
      </div>
    </div>
  );
}
