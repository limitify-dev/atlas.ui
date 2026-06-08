"use client";

import { useMemo, useState } from "react";
import { Boxes, CheckCheck, ClipboardCheck, PackagePlus, Search, Send, Wrench } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";

type StockStatus = "Healthy" | "Low" | "Out";
type Condition = "Good" | "Fair" | "Damaged" | "Lost";

type StockRow = {
  id: string;
  title: string;
  classLevel: string;
  location: string;
  total: number;
  available: number;
  status: StockStatus;
  condition: Condition;
};

type AcquisitionRow = {
  id: string;
  item: string;
  source: "REB Supply" | "Purchase" | "Donation";
  quantity: number;
  stage: "Requested" | "Received" | "Cataloged";
};
type LogisticsRequest = {
  id: string;
  title: string;
  type: "Procurement" | "Repair" | "Replacement" | "Transfer";
  priority: "Low" | "Medium" | "High" | "Urgent";
  neededBy: string;
  status: "Submitted" | "In Review" | "Approved" | "Completed";
  note: string;
};

const stockRows: StockRow[] = [
  {
    id: "STK-001",
    title: "Mathematics for Secondary One",
    classLevel: "S1",
    location: "Shelf A1",
    total: 86,
    available: 23,
    status: "Low",
    condition: "Good",
  },
  {
    id: "STK-002",
    title: "Integrated Science Practical Workbook",
    classLevel: "S2",
    location: "Shelf B2",
    total: 64,
    available: 8,
    status: "Low",
    condition: "Fair",
  },
  {
    id: "STK-003",
    title: "Reading for P4",
    classLevel: "P4",
    location: "Shelf C3",
    total: 90,
    available: 45,
    status: "Healthy",
    condition: "Good",
  },
  {
    id: "STK-004",
    title: "Rwanda Atlas (Schools Edition)",
    classLevel: "S1-S6",
    location: "Map Cabinet",
    total: 24,
    available: 0,
    status: "Out",
    condition: "Damaged",
  },
];

const acquisitions: AcquisitionRow[] = [
  {
    id: "ACQ-001",
    item: "S2 Science Lab Manual (REB Batch)",
    source: "REB Supply",
    quantity: 120,
    stage: "Received",
  },
  {
    id: "ACQ-002",
    item: "P4 Reading Supplement Pack",
    source: "Purchase",
    quantity: 80,
    stage: "Requested",
  },
  {
    id: "ACQ-003",
    item: "Reference Encyclopedias",
    source: "Donation",
    quantity: 25,
    stage: "Cataloged",
  },
];
const initialLogisticsRequests: LogisticsRequest[] = [
  {
    id: "LOG-001",
    title: "Replace 18 missing S2 science workbooks",
    type: "Replacement",
    priority: "High",
    neededBy: "2026-06-10",
    status: "In Review",
    note: "Needed before practical revision week.",
  },
  {
    id: "LOG-002",
    title: "Repair torn P4 reading class sets",
    type: "Repair",
    priority: "Medium",
    neededBy: "2026-06-15",
    status: "Approved",
    note: "12 copies with damaged covers.",
  },
];

function toneByStatus(status: StockStatus) {
  if (status === "Healthy") return "success" as const;
  if (status === "Low") return "warning" as const;
  return "danger" as const;
}

function toneByCondition(condition: Condition) {
  if (condition === "Good") return "success" as const;
  if (condition === "Fair") return "warning" as const;
  return "danger" as const;
}

function toneByAcqStage(stage: AcquisitionRow["stage"]) {
  if (stage === "Cataloged") return "success" as const;
  if (stage === "Received") return "primary" as const;
  return "warning" as const;
}
function toneByRequestStatus(status: LogisticsRequest["status"]) {
  if (status === "Completed") return "success" as const;
  if (status === "Approved") return "primary" as const;
  if (status === "In Review") return "warning" as const;
  return "neutral" as const;
}
function toneByPriority(priority: LogisticsRequest["priority"]) {
  if (priority === "Urgent") return "danger" as const;
  if (priority === "High") return "warning" as const;
  if (priority === "Medium") return "primary" as const;
  return "neutral" as const;
}

export default function LibraryInventoryStockPage() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | StockStatus>("All");
  const [requestTitle, setRequestTitle] = useState("");
  const [requestType, setRequestType] = useState<LogisticsRequest["type"]>("Procurement");
  const [requestPriority, setRequestPriority] = useState<LogisticsRequest["priority"]>("Medium");
  const [requestNeededBy, setRequestNeededBy] = useState("2026-06-15");
  const [requestNote, setRequestNote] = useState("");
  const [showRequestPanel, setShowRequestPanel] = useState(false);
  const [logisticsRequests, setLogisticsRequests] = useState<LogisticsRequest[]>(
    initialLogisticsRequests,
  );

  const filteredStock = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stockRows.filter((row) => {
      const matchesQuery =
        q.length === 0 ||
        row.title.toLowerCase().includes(q) ||
        row.classLevel.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || row.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [query, statusFilter]);

  const totals = {
    healthy: stockRows.filter((r) => r.status === "Healthy").length,
    low: stockRows.filter((r) => r.status === "Low").length,
    out: stockRows.filter((r) => r.status === "Out").length,
    damaged: stockRows.filter((r) => r.condition === "Damaged" || r.condition === "Lost").length,
  };
  const submitLogisticsRequest = () => {
    if (!requestTitle.trim()) return;
    const next: LogisticsRequest = {
      id: `LOG-${String(logisticsRequests.length + 1).padStart(3, "0")}`,
      title: requestTitle.trim(),
      type: requestType,
      priority: requestPriority,
      neededBy: requestNeededBy,
      status: "Submitted",
      note: requestNote.trim() || "No additional notes.",
    };
    setLogisticsRequests((prev) => [next, ...prev]);
    setRequestTitle("");
    setRequestType("Procurement");
    setRequestPriority("Medium");
    setRequestNeededBy("2026-06-15");
    setRequestNote("");
  };

  return (
    <div className="space-y-5">
      <section>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Inventory & Stock</h1>
        <p className="mt-2 body-font text-sm text-zinc-500">
          Monitor stock health, run stock-taking controls, and manage intake and condition workflows.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Healthy Titles", value: totals.healthy, note: "No action needed", icon: CheckCheck },
          { label: "Low Stock", value: totals.low, note: "Replenishment needed", icon: Boxes },
          { label: "Out of Stock", value: totals.out, note: "Immediate gap", icon: ClipboardCheck },
          { label: "Damaged/Lost", value: totals.damaged, note: "Repair/replace", icon: Wrench },
        ].map((item) => (
          <SketchCard key={item.label} className="rounded-xl bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="body-font text-xs text-zinc-400">{item.label}</p>
              <item.icon size={14} className="text-[#406AAF]" />
            </div>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{item.value}</p>
            <p className="body-font mt-1 text-xs text-zinc-500">{item.note}</p>
          </SketchCard>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-0">
          <div className="border-b border-zinc-100 px-4 py-3">
            <h2 className="atlas-font text-sm font-black text-[#1A1020]">Stock Register</h2>
            <p className="body-font mt-1 text-xs text-zinc-500">Availability, location, and condition by title.</p>
          </div>

          <div className="grid gap-2 border-b border-zinc-100 bg-[#F8FAFD] p-3 md:grid-cols-[1fr_auto]">
            <div className="relative">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title or class"
                className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-8 pr-3 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "All" | StockStatus)}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
            >
              <option>All</option>
              <option>Healthy</option>
              <option>Low</option>
              <option>Out</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-240 body-font text-xs">
              <thead>
                <tr className="text-left text-zinc-400">
                  {["Title", "Class", "Location", "Available", "Stock", "Condition"].map((head) => (
                    <th key={head} className="px-4 py-3 font-medium">{head}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredStock.map((row) => (
                  <tr key={row.id} className="border-t border-zinc-100 text-[#1A1020]">
                    <td className="px-4 py-3 font-semibold">{row.title}</td>
                    <td className="px-4 py-3 text-zinc-600">{row.classLevel}</td>
                    <td className="px-4 py-3 text-zinc-600">{row.location}</td>
                    <td className="px-4 py-3 text-zinc-600">{row.available}/{row.total}</td>
                    <td className="px-4 py-3">
                      <AcademicsStatusBadge tone={toneByStatus(row.status)}>{row.status}</AcademicsStatusBadge>
                    </td>
                    <td className="px-4 py-3">
                      <AcademicsStatusBadge tone={toneByCondition(row.condition)}>{row.condition}</AcademicsStatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SketchCard>

        <div className="space-y-4">
          <SketchCard title="Stock-Take Controls" className="border border-zinc-200/70 bg-white">
            <div className="space-y-2.5 body-font text-xs text-zinc-600">
              <p className="rounded-lg bg-zinc-50 px-3 py-2.5">Cycle: Term 2 Week 8 stock verification.</p>
              <p className="rounded-lg bg-zinc-50 px-3 py-2.5">Discrepancies unresolved: 23 items.</p>
              <p className="rounded-lg bg-zinc-50 px-3 py-2.5">Physical count completion: 71%.</p>
              <button className="inline-flex items-center gap-1 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white">
                <PackagePlus size={12} />
                Start New Count
              </button>
            </div>
          </SketchCard>

          <SketchCard title="Acquisition Pipeline" className="border border-zinc-200/70 bg-white">
            <div className="space-y-2.5">
              {acquisitions.map((row) => (
                <div key={row.id} className="rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-3">
                  <p className="body-font text-xs font-semibold text-[#1A1020]">{row.item}</p>
                  <p className="mt-1 body-font text-[11px] text-zinc-500">{row.source} · Qty {row.quantity}</p>
                  <AcademicsStatusBadge tone={toneByAcqStage(row.stage)} className="mt-2 px-2 py-0.75 text-[10px]">
                    {row.stage}
                  </AcademicsStatusBadge>
                </div>
              ))}
            </div>
          </SketchCard>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="atlas-font text-sm font-black text-[#1A1020]">
              Logistics Coordination
            </h2>
            <p className="body-font mt-1 text-xs text-zinc-500">
              Submit needs to logistics and track request progress from review to completion.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowRequestPanel((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 body-font text-xs font-semibold text-[#406AAF] hover:bg-[#EEF4FB]"
          >
            <Send size={12} />
            {showRequestPanel ? "Hide Request Form" : "Request To Logistics"}
          </button>
        </div>
        <div className={`grid gap-4 ${showRequestPanel ? "xl:grid-cols-[minmax(0,1fr)_360px]" : "xl:grid-cols-1"}`}>
        <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-0">
          <div className="border-b border-zinc-100 px-4 py-3">
            <h2 className="atlas-font text-sm font-black text-[#1A1020]">Logistics Request Tracker</h2>
            <p className="body-font mt-1 text-xs text-zinc-500">Monitor all requests sent to logistics and their progress.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-220 body-font text-xs">
              <thead>
                <tr className="text-left text-zinc-400">
                  {["Request", "Type", "Priority", "Needed By", "Status", "Notes"].map((head) => (
                    <th key={head} className="px-4 py-3 font-medium">{head}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logisticsRequests.map((row) => (
                  <tr key={row.id} className="border-t border-zinc-100 text-[#1A1020]">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{row.title}</p>
                      <p className="text-[11px] text-zinc-400">{row.id}</p>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">{row.type}</td>
                    <td className="px-4 py-3">
                      <AcademicsStatusBadge tone={toneByPriority(row.priority)}>
                        {row.priority}
                      </AcademicsStatusBadge>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">{row.neededBy}</td>
                    <td className="px-4 py-3">
                      <AcademicsStatusBadge tone={toneByRequestStatus(row.status)}>
                        {row.status}
                      </AcademicsStatusBadge>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SketchCard>
        {showRequestPanel ? (
        <SketchCard title="Request To Logistics" className="border border-zinc-200/70 bg-white">
          <div className="space-y-2">
            <div className="space-y-1">
              <span className="body-font text-[11px] text-zinc-500">Request Title</span>
              <input
                value={requestTitle}
                onChange={(e) => setRequestTitle(e.target.value)}
                placeholder="e.g. Replace 20 worn S1 math books"
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Type</span>
                <select
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value as LogisticsRequest["type"])}
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
                >
                  <option>Procurement</option>
                  <option>Repair</option>
                  <option>Replacement</option>
                  <option>Transfer</option>
                </select>
              </div>
              <div className="space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Priority</span>
                <select
                  value={requestPriority}
                  onChange={(e) => setRequestPriority(e.target.value as LogisticsRequest["priority"])}
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Urgent</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <span className="body-font text-[11px] text-zinc-500">Needed By</span>
              <input
                type="date"
                value={requestNeededBy}
                onChange={(e) => setRequestNeededBy(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
              />
            </div>
            <div className="space-y-1">
              <span className="body-font text-[11px] text-zinc-500">Notes</span>
              <textarea
                value={requestNote}
                onChange={(e) => setRequestNote(e.target.value)}
                rows={3}
                placeholder="Context for logistics team..."
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
              />
            </div>
            <button
              type="button"
              onClick={submitLogisticsRequest}
              className="inline-flex items-center gap-1 rounded-lg bg-[#406AAF] px-3 py-2 body-font text-xs font-semibold text-white hover:bg-[#2f578f]"
            >
              <Send size={12} />
              Submit Request
            </button>
          </div>
        </SketchCard>
        ) : null}
        </div>
      </section>
    </div>
  );
}
