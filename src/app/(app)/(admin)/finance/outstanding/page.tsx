"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, FileSpreadsheet, Search, X } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import type { Invoice } from "@/lib/finance";

// ─── Types ────────────────────────────────────────────────────────────────────

type PaymentStatus = "Paid" | "Pending" | "Overdue" | "Promise" | "Partial" | "Submitted";

type Balance = {
  id: string;
  studentName: string;
  parentName: string;
  parentPhone: string;
  classroomName: string;
  feeItemName: string;
  amountDue: number;
  amountPaid: number;
  dueDate: string;
  status: PaymentStatus;
  currency: string;
  parentNote?: string;
  promiseDate?: string;
};

// ─── Constants & helpers ──────────────────────────────────────────────────────

const STATUS_CFG: Record<PaymentStatus, { label: string; cls: string }> = {
  Paid: { label: "Paid", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  Submitted: { label: "Awaiting Approval", cls: "border-violet-200 bg-violet-50 text-violet-700" },
  Pending: { label: "Pending", cls: "border-amber-200 bg-amber-50 text-amber-700" },
  Overdue: { label: "Overdue", cls: "border-rose-200 bg-rose-50 text-rose-700" },
  Promise: { label: "Promise to Pay", cls: "border-blue-200 bg-blue-50 text-blue-700" },
  Partial: { label: "Partial", cls: "border-orange-200 bg-orange-50 text-orange-700" },
};

const STATUS_FILTERS = ["All", "Submitted", "Pending", "Overdue", "Partial", "Promise", "Paid"] as const;

function mapApiStatus(status: Invoice["status"]): PaymentStatus {
  switch (status) {
    case "PAID": return "Paid";
    case "OVERDUE": return "Overdue";
    case "PARTIALLY_PAID": return "Partial";
    case "CANCELLED": return "Paid"; // treat cancelled as non-outstanding
    default: return "Pending";
  }
}

function fmtAmt(n: number, cur = "RWF") {
  return `${n.toLocaleString()} ${cur}`;
}
function fmtDate(d: string) {
  return new Date(`${d}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function StatusBadge({ s }: { s: PaymentStatus }) {
  const c = STATUS_CFG[s];
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 body-font text-[11px] font-semibold", c.cls)}>
      {c.label}
    </span>
  );
}

function invoiceToBalance(inv: Invoice): Balance {
  return {
    id: inv.id,
    studentName: inv.studentName,
    parentName: "—",
    parentPhone: "—",
    classroomName: "—",
    feeItemName: inv.feeDescription,
    amountDue: inv.amount,
    amountPaid: inv.amountPaid,
    dueDate: inv.dueDate,
    status: mapApiStatus(inv.status),
    currency: "RWF",
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FinanceOutstandingPage() {
  const [balances, setBalances] = useState<Balance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("All");
  const [search, setSearch] = useState("");
  const [reminderSentIds, setReminderSentIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    api.get<Invoice[]>("/finance/invoices", { page: 1, limit: 200 })
      .then((res) => {
        const raw = (res as unknown as { data: Invoice[] }).data ?? [];
        setBalances(raw.map(invoiceToBalance));
      })
      .catch(() => setBalances([]))
      .finally(() => setIsLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let list = balances;
    if (statusFilter !== "All") list = list.filter((b) => b.status === statusFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((b) => b.studentName.toLowerCase().includes(q) || b.parentName.toLowerCase().includes(q));
    }
    return list;
  }, [balances, statusFilter, search]);

  const submittedCount = balances.filter((b) => b.status === "Submitted").length;

  function approvePayment(id: string) {
    setBalances((prev) => prev.map((b) => b.id === id ? { ...b, status: "Paid", amountPaid: b.amountDue } : b));
    setExpandedId(null);
  }

  function declinePayment(id: string) {
    setBalances((prev) => prev.map((b) => (b.id === id ? { ...b, status: "Pending" } : b)));
    setExpandedId(null);
  }

  function sendReminder(id: string) {
    setReminderSentIds((prev) => new Set([...prev, id]));
  }

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Outstanding Payments"
        subtitle="Review parent payment submissions and send reminders for pending balances."
        breadcrumbs={["Finance", "Outstanding Payments"]}
        actions={
          <button
            onClick={() => setShowImport((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
          >
            <FileSpreadsheet size={13} /> Import Excel
          </button>
        }
      />

      {submittedCount > 0 && (
        <div className="flex items-center gap-2.5 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3">
          <CheckCircle2 size={14} className="text-violet-600 shrink-0" />
          <p className="body-font text-xs font-semibold text-violet-800">
            {submittedCount} payment{submittedCount !== 1 ? "s" : ""} submitted by parents — awaiting your approval
          </p>
          <button onClick={() => setStatusFilter("Submitted")} className="ml-auto body-font text-[11px] font-semibold text-violet-700 hover:underline">
            Review now
          </button>
        </div>
      )}

      {showImport && (
        <SketchCard className="border border-zinc-200/70 bg-white">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="body-font text-xs font-semibold text-zinc-700">Import Balances from Excel</p>
              <p className="body-font text-[11px] text-zinc-400 mt-0.5">Upload a spreadsheet with student name, class, fee item, amount due, and parent contact.</p>
            </div>
            <button className="body-font text-[11px] text-[#427AB5] hover:underline shrink-0">Download template</button>
          </div>
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-200 py-7 text-center cursor-pointer hover:border-zinc-300 hover:bg-zinc-50 transition-colors">
            <FileSpreadsheet size={22} className="text-zinc-300 mb-2" />
            <p className="body-font text-sm font-semibold text-zinc-600">Drop your Excel file here</p>
            <p className="body-font text-xs text-zinc-400 mt-0.5">or <span className="text-[#1A1020] font-semibold underline underline-offset-2">browse files</span>&nbsp;&middot; .xlsx &middot; .csv</p>
          </div>
        </SketchCard>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-48">
          <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or parent..."
            className="w-full rounded-xl border border-zinc-200 bg-white pl-8 pr-8 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-400 focus:border-zinc-400"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"><X size={12} /></button>
          )}
        </div>
        <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
          {STATUS_FILTERS.map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={cn("px-3 py-2 body-font text-xs font-semibold transition-colors", statusFilter === s ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50")}
            >{s}</button>
          ))}
        </div>
      </div>

      <SketchCard className="border border-zinc-200/70 bg-white p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
          <p className="body-font text-xs text-zinc-400">
            {isLoading ? "Loading..." : `${filtered.length} record${filtered.length !== 1 ? "s" : ""}`}
          </p>
          {statusFilter !== "All" && (
            <button onClick={() => setStatusFilter("All")} className="body-font text-[11px] text-zinc-400 hover:text-zinc-600 flex items-center gap-1">
              <X size={10} /> Clear filter
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-175 text-left">
            <thead>
              <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                <th className="px-4 py-3">Student / Parent</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Fee Item</th>
                <th className="px-4 py-3 text-right">Amount Due</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 w-36" />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center body-font text-xs text-zinc-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center body-font text-xs text-zinc-400">No balances match your filters.</td></tr>
              ) : (
                filtered.map((b) => (
                  <>
                    <tr
                      key={b.id}
                      className={cn(
                        "border-b border-zinc-100 text-sm text-zinc-700 transition-colors",
                        b.status === "Submitted" ? "bg-violet-50/40 hover:bg-violet-50/70" : "hover:bg-zinc-50",
                      )}
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1A1020]">{b.studentName}</p>
                        <p className="text-xs text-zinc-400">{b.parentName} &middot; {b.parentPhone}</p>
                      </td>
                      <td className="px-4 py-3">{b.classroomName}</td>
                      <td className="px-4 py-3 text-zinc-600">{b.feeItemName}</td>
                      <td className="px-4 py-3 text-right font-semibold text-[#1A1020]">{fmtAmt(b.amountDue, b.currency)}</td>
                      <td className="px-4 py-3 text-right text-zinc-500">{fmtAmt(b.amountPaid, b.currency)}</td>
                      <td className="px-4 py-3">{fmtDate(b.dueDate)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <StatusBadge s={b.status} />
                          {b.status === "Promise" && b.promiseDate && (
                            <span className="body-font text-[10px] text-blue-500">by {fmtDate(b.promiseDate)}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5 flex-wrap">
                          {b.status === "Submitted" && (
                            <button
                              onClick={() => setExpandedId(expandedId === b.id ? null : b.id)}
                              className="body-font text-[11px] font-semibold text-violet-700 border border-violet-200 bg-violet-50 rounded-lg px-2 py-1 hover:bg-violet-100 transition-colors"
                            >Review</button>
                          )}
                          {(b.status === "Pending" || b.status === "Overdue" || b.status === "Partial" || b.status === "Promise") && (
                            <button
                              onClick={() => sendReminder(b.id)} disabled={reminderSentIds.has(b.id)}
                              className={cn("body-font text-[11px] font-semibold border rounded-lg px-2 py-1 transition-colors",
                                reminderSentIds.has(b.id) ? "border-zinc-200 bg-zinc-50 text-zinc-300 cursor-default" : "border-zinc-200 text-zinc-500 hover:bg-zinc-50")}
                            >
                              {reminderSentIds.has(b.id) ? "Reminded" : "Remind"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {b.status === "Submitted" && expandedId === b.id && (
                      <tr className="border-b border-violet-100 bg-violet-50/60">
                        <td colSpan={8} className="px-6 py-4">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <p className="body-font text-xs font-semibold text-violet-900 mb-1">Parent note</p>
                              <p className="body-font text-sm text-zinc-700">{b.parentNote || "No note provided."}</p>
                            </div>
                            <div className="flex gap-2 shrink-0">
                              <button onClick={() => declinePayment(b.id)} className="body-font text-xs font-semibold text-zinc-500 border border-zinc-200 bg-white rounded-lg px-3 py-1.5 hover:bg-zinc-50 transition-colors">Decline</button>
                              <button onClick={() => approvePayment(b.id)} className="body-font text-xs font-semibold text-white bg-emerald-600 rounded-lg px-3 py-1.5 hover:bg-emerald-700 transition-colors">Approve Payment</button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SketchCard>
    </div>
  );
}
