"use client";

import { AlertTriangle, CheckCircle2, ClipboardList, Wrench } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import { useLogisticsMock } from "@/components/admin/logistics/LogisticsMockContext";

export default function LogisticsDashboardPage() {
  const { facilities, inventory, fleet, procurement, priorityQueue, resolveQueueItem } = useLogisticsMock();

  const openFacility = facilities.filter((f) => f.status !== "Stable").length;
  const lowInventory = inventory.filter((i) => i.stock <= i.threshold).length;
  const readyFleet = fleet.filter((v) => v.status === "Ready").length;
  const pendingProcurement = procurement.filter((p) => p.stage !== "Delivered").length;

  const modules = [
    {
      name: "Facilities",
      status: openFacility > 0 ? "In Progress" : "Stable",
      note: `${openFacility} active tickets or inspections`,
    },
    {
      name: "Inventory & Assets",
      status: lowInventory > 0 ? "Needs Attention" : "Stable",
      note: `${lowInventory} low/out-of-stock categories`,
    },
    {
      name: "Transportation",
      status: readyFleet < fleet.length ? "Needs Attention" : "Stable",
      note: `${readyFleet}/${fleet.length} vehicles ready`,
    },
    {
      name: "Procurement",
      status: pendingProcurement > 0 ? "In Progress" : "Stable",
      note: `${pendingProcurement} active requests in workflow`,
    },
  ];

  const kpis = [
    { label: "Open Facility Tickets", value: String(openFacility), note: "Excludes stable facilities", Icon: Wrench },
    { label: "Pending Purchase Requests", value: String(pendingProcurement), note: "Not yet delivered", Icon: ClipboardList },
    { label: "Fleet Readiness", value: `${Math.round((readyFleet / Math.max(fleet.length, 1)) * 100)}%`, note: `${readyFleet}/${fleet.length} ready`, Icon: CheckCircle2 },
    { label: "Compliance Placeholders", value: "9", note: "Placeholder only", Icon: AlertTriangle },
  ];

  return (
    <div className="space-y-5">
      <section>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Logistics Dashboard</h1>
        <p className="mt-2 body-font text-sm text-zinc-500">School-wide operational command view with interactive queue handling.</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => (
          <SketchCard key={item.label} className="rounded-xl bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="body-font text-xs text-zinc-400">{item.label}</p>
              <item.Icon size={14} className="text-[#406AAF]" />
            </div>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{item.value}</p>
            <p className="body-font mt-1 text-xs text-zinc-500">{item.note}</p>
          </SketchCard>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <SketchCard title="Module Status" className="border border-zinc-200/70 bg-white">
          <div className="space-y-2.5">
            {modules.map((item) => (
              <div key={item.name} className="rounded-lg border border-zinc-200/80 bg-zinc-50/70 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="body-font text-xs font-semibold text-[#1A1020]">{item.name}</p>
                  <span className="rounded-full bg-white px-2 py-0.5 body-font text-[10px] text-zinc-500 border border-zinc-200">
                    {item.status}
                  </span>
                </div>
                <p className="mt-1 body-font text-[11px] text-zinc-500">{item.note}</p>
              </div>
            ))}
          </div>
        </SketchCard>

        <SketchCard title="Priority Queue" className="border border-zinc-200/70 bg-white">
          <div className="space-y-2.5 body-font text-xs text-zinc-600">
            {priorityQueue.length === 0 ? <p className="text-zinc-500">No pending queue items.</p> : null}
            {priorityQueue.map((task) => (
              <div key={task} className="rounded-lg bg-zinc-50 px-3 py-2.5">
                <p>{task}</p>
                <button
                  className="mt-2 rounded-md border border-zinc-200 bg-white px-2 py-1 text-[11px] text-zinc-600 hover:bg-zinc-100"
                  onClick={() => resolveQueueItem(task)}
                >
                  Mark done
                </button>
              </div>
            ))}
          </div>
        </SketchCard>
      </section>
    </div>
  );
}
