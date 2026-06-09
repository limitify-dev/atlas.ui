"use client";

import { useEffect, useState } from "react";
import { CreditCard, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { api } from "@/lib/api";
import SketchCard from "@/components/admin/common/SketchCard";

interface Subscription {
  tenantId: string;
  tenantName?: string;
  plan: string;
  status: string;
  startDate: string;
  endDate: string;
  maxStudents?: number;
  maxTeachers?: number;
  usedStudents?: number;
  usedTeachers?: number;
}

const STATUS_STYLES: Record<string, string> = {
  ACTIVE:   "bg-emerald-100 text-emerald-700",
  TRIAL:    "bg-blue-100 text-blue-700",
  EXPIRED:  "bg-rose-100 text-rose-700",
  SUSPENDED: "bg-amber-100 text-amber-700",
};

export default function StudioSubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "ACTIVE" | "EXPIRED" | "TRIAL">("ALL");

  useEffect(() => {
    api.get<any[]>("/subscriptions")
      .then((res) => setSubscriptions(Array.isArray(res.data) ? res.data : []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const filtered = subscriptions.filter((s) => filter === "ALL" || s.status === filter);

  const counts = {
    ALL: subscriptions.length,
    ACTIVE: subscriptions.filter((s) => s.status === "ACTIVE").length,
    TRIAL: subscriptions.filter((s) => s.status === "TRIAL").length,
    EXPIRED: subscriptions.filter((s) => s.status === "EXPIRED").length,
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
                  const daysLeft = Math.ceil((new Date(s.endDate).getTime() - Date.now()) / 86400000);
                  return (
                    <tr key={s.tenantId} className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-[#1A1020]">{s.tenantName || s.tenantId.slice(0, 8)}</td>
                      <td className="px-4 py-3 text-zinc-500">{s.plan}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[s.status] || "bg-zinc-100 text-zinc-600"}`}>
                          {s.status === "ACTIVE" && <CheckCircle2 size={10} />}
                          {s.status === "EXPIRED" && <AlertTriangle size={10} />}
                          {s.status === "TRIAL" && <Clock size={10} />}
                          {s.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={daysLeft < 0 ? "text-rose-600 font-semibold" : daysLeft < 30 ? "text-amber-600 font-semibold" : "text-zinc-500"}>
                          {daysLeft < 0 ? `${Math.abs(daysLeft)}d ago` : `${daysLeft}d left`}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-500">
                        {s.usedStudents ?? "—"} / {s.maxStudents ?? "∞"}
                      </td>
                      <td className="px-4 py-3 text-zinc-500">
                        {s.usedTeachers ?? "—"} / {s.maxTeachers ?? "∞"}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={async () => {
                            const days = prompt("Extend by how many days?");
                            if (!days || isNaN(Number(days))) return;
                            await api.post(`/subscriptions/${s.tenantId}/extend`, { days: Number(days) });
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
