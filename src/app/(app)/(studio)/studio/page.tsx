"use client";

import { useEffect, useState } from "react";
import { Building2, CreditCard, TrendingUp, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";
import SketchCard from "@/components/admin/common/SketchCard";

interface PlatformStats {
  totalTenants: number;
  activeTenants: number;
  activeSubscriptions: number;
  trialSubscriptions: number;
  expiredSubscriptions: number;
  monthlyRevenue: number;
}

export default function StudioOverviewPage() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api.get<PlatformStats>("/platform-analytics/stats")
      .then((res) => setStats(res.data))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const metrics = [
    { label: "Total Tenants",        value: stats?.totalTenants,         icon: Building2,    iconBg: "#406AAF", iconFg: "#fff" },
    { label: "Active Tenants",       value: stats?.activeTenants,        icon: TrendingUp,   iconBg: "#D8F3E6", iconFg: "#166534" },
    { label: "Active Subscriptions", value: stats?.activeSubscriptions,  icon: CreditCard,   iconBg: "#F7DD7D", iconFg: "#1A1020" },
    { label: "Expiring / Expired",   value: stats?.expiredSubscriptions, icon: AlertTriangle, iconBg: "#FFE8BE", iconFg: "#8A4B00" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="atlas-font text-2xl font-black tracking-tight text-[#1A1020]">Atlas Studio</h1>
        <p className="body-font mt-1 text-sm text-zinc-500">Platform management for tenant onboarding, subscriptions, and analytics.</p>
      </div>

      {/* Metric cards */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-b from-white to-[#F7FAFF]">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((m, idx) => (
            <div
              key={m.label}
              className={[
                "p-4 sm:p-5",
                idx < 2 ? "sm:border-b sm:border-zinc-200/80 xl:border-b-0" : "",
                idx < 3 ? "xl:border-r xl:border-zinc-200/80" : "",
              ].filter(Boolean).join(" ")}
            >
              <p className="body-font text-sm text-zinc-500">{m.label}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
                  {isLoading ? "—" : (m.value ?? 0)}
                </p>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: m.iconBg, color: m.iconFg }}>
                  <m.icon size={18} strokeWidth={2.1} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Revenue */}
      <SketchCard title="Monthly Revenue" className="bg-white rounded-2xl">
        <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
          {isLoading ? "—" : `$${(stats?.monthlyRevenue ?? 0).toLocaleString()}`}
        </p>
        <p className="body-font mt-1 text-xs text-zinc-400">Total active subscription revenue this month</p>
      </SketchCard>
    </div>
  );
}
