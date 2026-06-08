"use client";

import { useState } from "react";
import { BadgeCheck, FileText, ShoppingCart, Truck } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import {
  type ProcurementStage,
  useLogisticsMock,
} from "@/components/admin/logistics/LogisticsMockContext";

export default function LogisticsProcurementSuppliersPage() {
  const { procurement, addProcurement, advanceProcurementStage } = useLogisticsMock();
  const [item, setItem] = useState("");
  const [vendor, setVendor] = useState("");
  const [amount, setAmount] = useState(0);
  const [stage, setStage] = useState<ProcurementStage>("Draft");

  return (
    <div className="space-y-5">
      <section>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Procurement & Suppliers</h1>
        <p className="mt-2 body-font text-sm text-zinc-500">Interactive requisition pipeline and supplier workflow.</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Open PRs", value: String(procurement.filter((p) => p.stage !== "Delivered").length), note: "Across departments", Icon: FileText },
          { label: "Approved/Sourcing", value: String(procurement.filter((p) => p.stage === "Approval" || p.stage === "Sourcing").length), note: "In workflow", Icon: BadgeCheck },
          { label: "Active Suppliers", value: String(new Set(procurement.map((p) => p.vendor)).size), note: "From PR records", Icon: ShoppingCart },
          { label: "Pending Deliveries", value: String(procurement.filter((p) => p.stage === "PO Issued").length), note: "Awaiting receipt", Icon: Truck },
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

      <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-4">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <input value={item} onChange={(e) => setItem(e.target.value)} className="rounded-md border border-zinc-200 px-2 py-1.5 text-xs" placeholder="Requested item" />
          <input value={vendor} onChange={(e) => setVendor(e.target.value)} className="rounded-md border border-zinc-200 px-2 py-1.5 text-xs" placeholder="Supplier" />
          <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="rounded-md border border-zinc-200 px-2 py-1.5 text-xs" placeholder="Amount" />
          <select value={stage} onChange={(e) => setStage(e.target.value as ProcurementStage)} className="rounded-md border border-zinc-200 px-2 py-1.5 text-xs">
            <option value="Draft">Draft</option>
            <option value="Approval">Approval</option>
            <option value="Sourcing">Sourcing</option>
            <option value="PO Issued">PO Issued</option>
          </select>
          <button
            className="rounded-md bg-[#406AAF] px-3 py-2 body-font text-xs font-semibold text-white hover:bg-[#2f578f]"
            onClick={() => {
              if (!item.trim() || !vendor.trim()) return;
              addProcurement({ item: item.trim(), vendor: vendor.trim(), amount, stage });
              setItem("");
              setVendor("");
              setAmount(0);
              setStage("Draft");
            }}
          >
            Create PR
          </button>
        </div>
      </SketchCard>

      <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-0">
        <div className="border-b border-zinc-100 px-4 py-3">
          <h2 className="atlas-font text-sm font-black text-[#1A1020]">Procurement Workflow</h2>
          <p className="body-font mt-1 text-xs text-zinc-500">Advance each request through stages as needed.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-220 body-font text-xs">
            <thead>
              <tr className="text-left text-zinc-400">
                {['PR ID', 'Item', 'Supplier', 'Amount', 'Stage', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {procurement.map((row) => (
                <tr key={row.id} className="border-t border-zinc-100 text-[#1A1020]">
                  <td className="px-4 py-3 font-semibold">{row.id}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.item}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.vendor}</td>
                  <td className="px-4 py-3 text-zinc-600">${row.amount.toLocaleString()}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.stage}</td>
                  <td className="px-4 py-3">
                    <button
                      className="rounded border border-zinc-200 bg-white px-2 py-1 text-[11px]"
                      onClick={() => advanceProcurementStage(row.id)}
                    >
                      Advance Stage
                    </button>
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
