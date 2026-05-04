"use client";

import { useMemo, useState } from "react";
import { BarChart3, CircleDollarSign, Download, TrendingUp } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import { useLogisticsMock } from "@/components/admin/logistics/LogisticsMockContext";

export default function LogisticsReportsAnalyticsPage() {
  const { facilities, inventory, fleet, supportServices, procurement } = useLogisticsMock();
  const [stream, setStream] = useState("All");

  const utilization = useMemo(
    () => [
      { stream: "Facilities", budget: Math.min(100, facilities.filter((f) => f.status !== "Stable").length * 12 + 40), efficiency: 100 - facilities.filter((f) => f.status !== "Stable").length * 3 },
      { stream: "Transportation", budget: Math.min(100, fleet.filter((f) => f.status !== "Ready").length * 14 + 45), efficiency: Math.round((fleet.filter((f) => f.status === "Ready").length / Math.max(fleet.length, 1)) * 100) },
      { stream: "Support Services", budget: Math.min(100, Math.round(supportServices.reduce((sum, s) => sum + s.monthlyCost, 0) / 80)), efficiency: Math.round(supportServices.reduce((sum, s) => sum + s.uptime, 0) / Math.max(supportServices.length, 1)) },
      { stream: "Procurement", budget: Math.min(100, procurement.filter((p) => p.stage !== "Delivered").length * 9 + 30), efficiency: 100 - procurement.filter((p) => p.stage === "Draft").length * 8 },
      { stream: "Inventory", budget: Math.min(100, inventory.filter((i) => i.stock <= i.threshold).length * 10 + 35), efficiency: 100 - inventory.filter((i) => i.stock <= i.threshold).length * 7 },
    ],
    [facilities, fleet, supportServices, procurement, inventory],
  );

  const visibleRows = stream === "All" ? utilization : utilization.filter((row) => row.stream === stream);
  const avgEfficiency = Math.round(utilization.reduce((sum, row) => sum + row.efficiency, 0) / utilization.length);
  const totalSpend = supportServices.reduce((sum, service) => sum + service.monthlyCost, 0) + procurement.reduce((sum, pr) => sum + pr.amount, 0);

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Reports & Analytics</h1>
          <p className="mt-2 body-font text-sm text-zinc-500">Interactive school-wide reporting from logistics mock operations.</p>
        </div>
        <button
          className="inline-flex items-center gap-1 rounded-lg bg-[#406AAF] px-3 py-2 body-font text-xs font-semibold text-white hover:bg-[#2f578f]"
          onClick={() => window.alert("Export placeholder: connect this action to your report service later.")}
        >
          <Download size={12} /> Export Report Bundle
        </button>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Monthly Logistics Spend", value: `$${totalSpend.toLocaleString()}`, note: "Mock rollup", Icon: CircleDollarSign },
          { label: "Operational Efficiency", value: `${avgEfficiency}%`, note: "Across all streams", Icon: TrendingUp },
          { label: "SLA Compliance", value: `${Math.max(65, avgEfficiency - 2)}%`, note: "Placeholder SLA", Icon: BarChart3 },
          { label: "Reports Generated", value: String(visibleRows.length), note: "Active stream cards", Icon: Download },
        ].map((item) => (
          <SketchCard key={item.label} className="rounded-xl bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="body-font text-xs text-zinc-400">{item.label}</p>
              <item.Icon size={14} className="text-[#406AAF]" />
            </div>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{item.value}</p>
            <p className="body-font mt-1 text-xs text-zinc-500">{item.note}</p>
          </SketchCard>
        ))}
      </section>

      <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-0">
        <div className="border-b border-zinc-100 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="atlas-font text-sm font-black text-[#1A1020]">Utilization by Stream</h2>
              <p className="body-font mt-1 text-xs text-zinc-500">Budget utilization and efficiency by logistics function.</p>
            </div>
            <select className="rounded-md border border-zinc-200 px-2 py-1.5 text-xs" value={stream} onChange={(e) => setStream(e.target.value)}>
              <option value="All">All</option>
              {utilization.map((row) => (
                <option key={row.stream} value={row.stream}>{row.stream}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="space-y-2.5 p-4">
          {visibleRows.map((row) => (
            <div key={row.stream} className="rounded-lg border border-zinc-100 bg-zinc-50/70 px-3 py-2.5">
              <div className="flex items-center justify-between body-font text-xs">
                <span className="font-semibold text-[#1A1020]">{row.stream}</span>
                <span className="text-zinc-500">Efficiency {Math.max(0, row.efficiency)}%</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-zinc-200">
                <div className="h-2 rounded-full bg-[#406AAF]" style={{ width: `${Math.max(0, row.budget)}%` }} />
              </div>
              <p className="mt-1 body-font text-[11px] text-zinc-500">Budget utilization: {row.budget}%</p>
            </div>
          ))}
        </div>
      </SketchCard>
    </div>
  );
}
