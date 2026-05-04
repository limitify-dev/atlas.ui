"use client";

import { Bus, Fuel, Route, Wrench } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import {
  type VehicleStatus,
  useLogisticsMock,
} from "@/components/admin/logistics/LogisticsMockContext";

const vehicleStatuses: VehicleStatus[] = ["Ready", "Service Due", "In Service"];

export default function LogisticsTransportationPage() {
  const { fleet, updateVehicleStatus, addFuelRequest } = useLogisticsMock();

  return (
    <div className="space-y-5">
      <section>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Transportation</h1>
        <p className="mt-2 body-font text-sm text-zinc-500">Interactive fleet readiness and route operations (school-wide only).</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Fleet Units", value: String(fleet.length), note: "Bus + vans", Icon: Bus },
          { label: "Operational", value: String(fleet.filter((v) => v.status === "Ready").length), note: "Ready today", Icon: Route },
          { label: "Fuel Requests", value: String(fleet.reduce((sum, v) => sum + v.fuelRequests, 0)), note: "Queued in module", Icon: Fuel },
          { label: "Service Due", value: String(fleet.filter((v) => v.status === "Service Due").length), note: "Needs attention", Icon: Wrench },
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
          <h2 className="atlas-font text-sm font-black text-[#1A1020]">Fleet Assignment Board</h2>
          <p className="body-font mt-1 text-xs text-zinc-500">Update readiness and submit fuel requests per route assignment.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-200 body-font text-xs">
            <thead>
              <tr className="text-left text-zinc-400">
                {['Unit', 'Route', 'Driver', 'Status', 'Fuel Requests', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fleet.map((row) => (
                <tr key={row.id} className="border-t border-zinc-100 text-[#1A1020]">
                  <td className="px-4 py-3 font-semibold">{row.unit}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.route}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.driver}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.status}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.fuelRequests}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <select
                        className="rounded border border-zinc-200 px-2 py-1 text-[11px]"
                        value={row.status}
                        onChange={(e) => updateVehicleStatus(row.id, e.target.value as VehicleStatus)}
                      >
                        {vehicleStatuses.map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                      <button
                        className="rounded border border-zinc-200 bg-white px-2 py-1 text-[11px]"
                        onClick={() => addFuelRequest(row.id)}
                      >
                        + Fuel Request
                      </button>
                    </div>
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
