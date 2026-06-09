"use client";

import { useEffect, useState } from "react";
import { CreditCard, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { api } from "@/lib/api";
import SketchCard from "@/components/admin/common/SketchCard";

interface TenantSub {
  id: string;
  name: string;
  subscriptionPlan: string;
  status: string;
  subscriptionStartDate?: string;
  subscriptionEndDate?: string;
  maxStudents?: number;
  maxTeachers?: number;
}

const STATUS_STYLES: Record<string, string> = {
  ACTIVE:    "bg-emerald-100 text-emerald-700",
  TRIAL:     "bg-blue-100 text-blue-700",
  EXPIRED:   "bg-rose-100 text-rose-700",
  INACTIVE:  "bg-zinc-100 text-zinc-600",
  SUSPENDED: "bg-amber-100 text-amber-700",
};

export default function StudioSubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<TenantSub[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "ACTIVE" | "EXPIRED" | "TRIAL">("ALL");

  useEffect(() => {
    // Tenants carry subscription info directly on the model
    api.get<any[]>("/tenants")
      .then((res) => setSubscriptions(Array.isArray(res.data) ? res.data : []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const filtered = subscriptions.filter((s) =>
    filter === "ALL" || s.status === filter
  );

  const counts = {
    ALL:     subscriptions.length,
    ACTIVE:  subscriptions.filter((s) => s.status === "ACTIVE").length,
    TRIAL:   subscriptions.filter((s) => s.status === "TRIAL").length,
    EXPIRED: subscriptions.filter((s) => s.status === "EXPIRED" || s.status === "INACTIVE").length,
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Subscriptions</h1>
        <p className="body-font mt-0.5 text-sm text-zinc-500">Monitor and manage all tenant subscriptions.</p>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {(["ALL", "ACTIVE", "TRIAL", "EXPIRED"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full body-font text-xs font-medium transition-all ${filter === f ? "bg-[#1A1020] text-white" : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"}`}
          >
            {f} <span className="ml-1 opacity-60">{counts[f]}</span>
          </button>
        ))}
      </div>

      <SketchCard className="bg-white rounded-2xl overflow-hidden">
        {isLoading ? (
          <p className="py-8 text-center body-font text-sm text-zinc-400">Loading subscriptions…</p>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center">
            <CreditCard size={32} className="mx-auto text-zinc-300 mb-3" />
            <p className="body-font text-sm text-zinc-400">No subscriptions found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full body-font text-sm text-left">
              <thead>
                <tr className="text-zinc-400 border-b border-zinc-100">
                  <th className="px-4 py-3 font-medium">Tenant</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Expires</th>
                  <th className="px-4 py-3 font-medium">Students</th>
                  <th className="px-4 py-3 font-medium">Teachers</th>
                  <th className="px-4 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => {
                  const endDate = s.subscriptionEndDate ? new Date(s.subscriptionEndDate) : null;
                  const daysLeft = endDate ? Math.ceil((endDate.getTime() - Date.now()) / 86400000) : null;
                  return (
                    <tr key={s.id} className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-[#1A1020]">{s.name}</td>
                      <td className="px-4 py-3 text-zinc-500">{s.subscriptionPlan}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[s.status] || "bg-zinc-100 text-zinc-600"}`}>
                          {s.status === "ACTIVE" && <CheckCircle2 size={10} />}
                          {(s.status === "EXPIRED" || s.status === "INACTIVE") && <AlertTriangle size={10} />}
                          {s.status === "TRIAL" && <Clock size={10} />}
                          {s.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {daysLeft === null ? "—" : (
                          <span className={daysLeft < 0 ? "text-rose-600 font-semibold" : daysLeft < 30 ? "text-amber-600 font-semibold" : "text-zinc-500"}>
                            {daysLeft < 0 ? `${Math.abs(daysLeft)}d ago` : `${daysLeft}d left`}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-zinc-500">
                        {s.maxStudents ?? "∞"}
                      </td>
                      <td className="px-4 py-3 text-zinc-500">
                        {s.maxTeachers ?? "∞"}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={async () => {
                            const days = prompt("Extend by how many days?");
                            if (!days || isNaN(Number(days))) return;
                            await api.post(`/subscriptions/${s.id}/extend`, { days: Number(days) });
                            window.location.reload();
                          }}
                          className="body-font text-xs font-medium text-[#406AAF] hover:underline"
                        >
                          Extend
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SketchCard>
    </div>
  );
}
