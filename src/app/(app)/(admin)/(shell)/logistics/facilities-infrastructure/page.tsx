"use client";

import { useMemo, useState } from "react";
import { Building2, ShieldCheck, Wrench } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import {
  type FacilityStatus,
  useLogisticsMock,
} from "@/components/admin/logistics/LogisticsMockContext";

const statuses: FacilityStatus[] = ["Stable", "Maintenance", "Repair Needed", "Inspection"];

export default function LogisticsFacilitiesInfrastructurePage() {
  const { facilities, addFacilityTicket, updateFacilityStatus } = useLogisticsMock();
  const [filter, setFilter] = useState<FacilityStatus | "All">("All");
  const [facilityName, setFacilityName] = useState("");
  const [due, setDue] = useState("2026-06-10");

  const rows = useMemo(
    () => facilities.filter((f) => (filter === "All" ? true : f.status === filter)),
    [facilities, filter],
  );

  const openCount = facilities.filter((f) => f.status !== "Stable").length;

  return (
    <div className="space-y-5">
      <section>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Facilities & Infrastructure</h1>
        <p className="mt-2 body-font text-sm text-zinc-500">School-wide facilities workflow with placeholders for compliance standards.</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Open Maintenance", value: String(openCount), note: "Interactive status updates", Icon: Wrench },
          { label: "Compliance Checks", value: "22", note: "Placeholder", Icon: ShieldCheck },
          { label: "Facility Registry", value: String(facilities.length), note: "Tracked facilities", Icon: Building2 },
          { label: "Pending Inspections", value: String(facilities.filter((f) => f.status === "Inspection").length), note: "Current queue", Icon: ShieldCheck },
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

      <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-4">
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label className="body-font text-xs text-zinc-500">Facility</label>
            <input
              value={facilityName}
              onChange={(e) => setFacilityName(e.target.value)}
              className="mt-1 block rounded-md border border-zinc-200 px-2 py-1.5 text-xs"
              placeholder="e.g. Library Annex"
            />
          </div>
          <div>
            <label className="body-font text-xs text-zinc-500">Due date</label>
            <input
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="mt-1 block rounded-md border border-zinc-200 px-2 py-1.5 text-xs"
            />
          </div>
          <button
            className="rounded-md bg-[#406AAF] px-3 py-2 body-font text-xs font-semibold text-white hover:bg-[#2f578f]"
            onClick={() => {
              if (!facilityName.trim()) return;
              addFacilityTicket(facilityName.trim(), due);
              setFacilityName("");
            }}
          >
            Create Ticket
          </button>
          <div className="ml-auto">
            <label className="body-font text-xs text-zinc-500">Status filter</label>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as FacilityStatus | "All")}
              className="mt-1 block rounded-md border border-zinc-200 px-2 py-1.5 text-xs"
            >
              <option>All</option>
              {statuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>
      </SketchCard>

      <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-0">
        <div className="border-b border-zinc-100 px-4 py-3">
          <h2 className="atlas-font text-sm font-black text-[#1A1020]">Facility Registry</h2>
          <p className="body-font mt-1 text-xs text-zinc-500">Inline status updates with maintenance ticket tracking.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-200 body-font text-xs">
            <thead>
              <tr className="text-left text-zinc-400">
                {['Facility', 'Status', 'Ticket', 'Due Date', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-zinc-100 text-[#1A1020]">
                  <td className="px-4 py-3 font-semibold">{row.facility}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.status}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.ticket}</td>
                  <td className="px-4 py-3 text-zinc-600">{row.due}</td>
                  <td className="px-4 py-3">
                    <select
                      value={row.status}
                      onChange={(e) => updateFacilityStatus(row.id, e.target.value as FacilityStatus)}
                      className="rounded-md border border-zinc-200 px-2 py-1 text-xs"
                    >
                      {statuses.map((status) => (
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
