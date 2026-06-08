"use client";

import { HandHelping, Lightbulb, UtensilsCrossed, Wallet } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import {
  type ServiceStatus,
  useLogisticsMock,
} from "@/components/admin/logistics/LogisticsMockContext";

const serviceStatuses: ServiceStatus[] = ["Stable", "Watch", "Critical"];

export default function LogisticsSupportServicesPage() {
  const { supportServices, updateSupportStatus } = useLogisticsMock();
  const totalCost = supportServices.reduce((sum, service) => sum + service.monthlyCost, 0);

  return (
    <div className="space-y-5">
      <section>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Support Services</h1>
        <p className="mt-2 body-font text-sm text-zinc-500">Interactive reliability tracking for feeding, utilities, cleaning, and security.</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Service Streams", value: String(supportServices.length), note: "Tracked weekly", Icon: HandHelping },
          { label: "Utilities Incidents", value: "5", note: "Placeholder", Icon: Lightbulb },
          { label: "Feeding Coverage", value: `${supportServices.find((s) => s.service === "Feeding Program")?.uptime ?? 0}%`, note: "Live from services", Icon: UtensilsCrossed },
          { label: "Monthly Service Spend", value: `$${totalCost.toLocaleString()}`, note: "Mock cost rollup", Icon: Wallet },
        ].map((kpi) => (
          <SketchCard key={kpi.label} className="rounded-xl bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="body-font text-xs text-zinc-400">{kpi.label}</p>
              <kpi.Icon size={14} className="text-[#406AAF]" />
            </div>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{kpi.value}</p>
            <p className="body-font mt-1 text-xs text-zinc-500">{kpi.note}</p>
          </SketchCard>
        ))}
      </section>

      <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-0">
        <div className="border-b border-zinc-100 px-4 py-3">
          <h2 className="atlas-font text-sm font-black text-[#1A1020]">Service Reliability Board</h2>
          <p className="body-font mt-1 text-xs text-zinc-500">School-wide reliability states with placeholder compliance checks.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-200 body-font text-xs">
            <thead>
              <tr className="text-left text-zinc-400">
                {['Service', 'Uptime', 'Owner', 'Status', 'Action'].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {supportServices.map((row) => (
                <tr key={row.id} className="border-t border-zinc-100 text-[#1A1020]">
                  <td className="px-4 py-3 font-semibold">{row.service}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.uptime}%</td>
                  <td className="px-4 py-3 text-zinc-600">{row.owner}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.status}</td>
                  <td className="px-4 py-3">
                    <select
                      className="rounded border border-zinc-200 px-2 py-1 text-[11px]"
                      value={row.status}
                      onChange={(e) => updateSupportStatus(row.id, e.target.value as ServiceStatus)}
                    >
                      {serviceStatuses.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SketchCard>
    </div>
  );
}
