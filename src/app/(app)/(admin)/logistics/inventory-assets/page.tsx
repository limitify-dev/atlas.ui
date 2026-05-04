"use client";

import { useState } from "react";
import { Boxes, ClipboardList, PackageCheck, TriangleAlert } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import { useLogisticsMock } from "@/components/admin/logistics/LogisticsMockContext";

function getStatus(stock: number, threshold: number) {
  if (stock <= 0) return "Out";
  if (stock <= threshold) return "Low";
  return "Healthy";
}

export default function LogisticsInventoryAssetsPage() {
  const { inventory, addInventoryItem, issueInventory, restockInventory } = useLogisticsMock();
  const [item, setItem] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState(0);
  const [threshold, setThreshold] = useState(0);

  const low = inventory.filter((i) => i.stock > 0 && i.stock <= i.threshold).length;
  const out = inventory.filter((i) => i.stock <= 0).length;

  return (
    <div className="space-y-5">
      <section>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Inventory & Assets</h1>
        <p className="mt-2 body-font text-sm text-zinc-500">Track, issue, and replenish stock at school-wide level.</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Asset Categories", value: String(new Set(inventory.map((i) => i.category)).size), note: "Dynamic from register", Icon: Boxes },
          { label: "Low Inventory", value: String(low), note: "Near threshold", Icon: TriangleAlert },
          { label: "Out of Stock", value: String(out), note: "Immediate action", Icon: ClipboardList },
          { label: "Tracked Items", value: String(inventory.length), note: "School-wide", Icon: PackageCheck },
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
          <input value={item} onChange={(e) => setItem(e.target.value)} className="rounded-md border border-zinc-200 px-2 py-1.5 text-xs" placeholder="Item" />
          <input value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-md border border-zinc-200 px-2 py-1.5 text-xs" placeholder="Category" />
          <input type="number" value={stock} onChange={(e) => setStock(Number(e.target.value))} className="rounded-md border border-zinc-200 px-2 py-1.5 text-xs" placeholder="Stock" />
          <input type="number" value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="rounded-md border border-zinc-200 px-2 py-1.5 text-xs" placeholder="Threshold" />
          <button
            className="rounded-md bg-[#406AAF] px-3 py-2 body-font text-xs font-semibold text-white hover:bg-[#2f578f]"
            onClick={() => {
              if (!item.trim() || !category.trim()) return;
              addInventoryItem({ item: item.trim(), category: category.trim(), stock, threshold });
              setItem("");
              setCategory("");
              setStock(0);
              setThreshold(0);
            }}
          >
            Add Item
          </button>
        </div>
      </SketchCard>

      <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-0">
        <div className="border-b border-zinc-100 px-4 py-3">
          <h2 className="atlas-font text-sm font-black text-[#1A1020]">Stock & Asset Register</h2>
          <p className="body-font mt-1 text-xs text-zinc-500">Issue/replenish actions are interactive.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-200 body-font text-xs">
            <thead>
              <tr className="text-left text-zinc-400">
                {['Item', 'Category', 'In Stock', 'Threshold', 'Status', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {inventory.map((row) => (
                <tr key={row.id} className="border-t border-zinc-100 text-[#1A1020]">
                  <td className="px-4 py-3 font-semibold">{row.item}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.category}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.stock}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.threshold}</td>
                  <td className="px-4 py-3 text-zinc-600">{getStatus(row.stock, row.threshold)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button className="rounded border border-zinc-200 bg-white px-2 py-1 text-[11px]" onClick={() => issueInventory(row.id, 1)}>Issue -1</button>
                      <button className="rounded border border-zinc-200 bg-white px-2 py-1 text-[11px]" onClick={() => restockInventory(row.id, 5)}>Restock +5</button>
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
