"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCheck, CheckCircle2, Clock3, X, Send } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────

type PromiseStatus = "ACTIVE" | "APPROVED" | "REFUSED" | "FULFILLED" | "OVERDUE";

type PromiseToPay = {
  id: string;
  invoiceId: string;
  studentName: string;
  parentName: string;
  parentPhone: string;
  classroomName: string;
  feeItemName: string;
  amountDue: number;
  amountPaid: number;
  amountOutstanding: number;
  currency: string;
  promiseDate: string;
  notes: string;
  status: PromiseStatus;
  approvalNote?: string;
  reminderSent: boolean;
};

type ApiPromise = {
  id: string;
  invoiceId?: string;
  promisedDate?: string;
  note?: string;
  status?: string;
  approvalNote?: string;
  invoice?: {
    id?: string;
    title?: string;
    amount?: number | string;
    amountPaid?: number | string;
    student?: {
      firstName?: string;
      lastName?: string;
      grade?: { name?: string; code?: string };
      section?: { name?: string };
    };
  };
};


// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmtAmt(n: number, cur = "RWF") {
  return `${n.toLocaleString()} ${cur}`;
}

function fmtDate(d: string) {
  const date = new Date(d);
  return isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function toNum(v: unknown): number {
  if (typeof v === "number") return v;
  if (typeof v === "string") return parseFloat(v) || 0;
  return 0;
}

function apiPromiseToPromise(p: ApiPromise): PromiseToPay {
  const inv = p.invoice;
  const student = inv?.student;
  const amount = toNum(inv?.amount);
  const paid = toNum(inv?.amountPaid);
  const gradeCode = student?.grade?.code ?? "";
  const sectionName = student?.section?.name ?? "";
  const classroomName =
    gradeCode && sectionName ? `${gradeCode}${sectionName}` : sectionName || gradeCode || "—";

  return {
    id: p.id,
    invoiceId: p.invoiceId ?? "",
    studentName: student
      ? `${student.firstName ?? ""} ${student.lastName ?? ""}`.trim() || "—"
      : "—",
    parentName: "—",
    parentPhone: "—",
    classroomName,
    feeItemName: inv?.title ?? "—",
    amountDue: amount,
    amountPaid: paid,
    amountOutstanding: Math.max(0, amount - paid),
    currency: "RWF",
    promiseDate: p.promisedDate ?? new Date().toISOString().slice(0, 10),
    notes: p.note ?? "",
    status: (p.status as PromiseStatus) ?? "ACTIVE",
    approvalNote: p.approvalNote,
    reminderSent: false,
  };
}


// ─── Status Badge ─────────────────────────────────────────────────────────────

function PromiseStatusBadge({ status }: { status: PromiseStatus }) {
  const cfg: Record<PromiseStatus, { label: string; cls: string }> = {
    ACTIVE: { label: "Pending Review", cls: "border-amber-200 bg-amber-50 text-amber-700" },
    APPROVED: { label: "Approved", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
    REFUSED: { label: "Refused", cls: "border-rose-200 bg-rose-50 text-rose-700" },
    FULFILLED: { label: "Fulfilled", cls: "border-blue-200 bg-blue-50 text-blue-700" },
    OVERDUE: { label: "Overdue", cls: "border-rose-200 bg-rose-50 text-rose-700" },
  };
  const c = cfg[status];
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 body-font text-[11px] font-semibold", c.cls)}>
      {c.label}
    </span>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FinanceFollowUpPage() {
  const [graceRequests, setGraceRequests] = useState<PromiseToPay[]>([]);
  const [expiringSoon, setExpiringSoon] = useState<PromiseToPay[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"requests" | "expiring" | "paid">("requests");

  const loadData = () => {
    setIsLoading(true);
    Promise.all([
      api.get<ApiPromise[]>("/finance/promises/pending")
        .then((res) => Array.isArray(res.data) ? res.data : [])
        .catch(() => [] as ApiPromise[]),
      api.get<ApiPromise[]>("/finance/promises/expiring-soon")
        .then((res) => Array.isArray(res.data) ? res.data : [])
        .catch(() => [] as ApiPromise[]),
    ]).then(([reqs, expiring]) => {
      setGraceRequests(reqs.map(apiPromiseToPromise));
      setExpiringSoon(expiring.map(apiPromiseToPromise));
    }).finally(() => setIsLoading(false));
  };

  useEffect(() => { loadData(); }, []);

  const activeRequests = graceRequests.filter((p) => p.status === "ACTIVE");
  const approvedRequests = graceRequests.filter((p) => p.status === "APPROVED");
  const refusedRequests = graceRequests.filter((p) => p.status === "REFUSED");
  const fulfilledRequests = graceRequests.filter((p) => p.status === "FULFILLED");

  const overdue = activeRequests.filter((p) => new Date(p.promiseDate) < new Date()).length;

  async function approvePromise(id: string, note?: string) {
    setActionError(null);
    try {
      await api.post(`/finance/promises/${id}/review`, { approved: true, approvalNote: note });
      loadData();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Failed to approve grace request.");
    }
  }

  async function refusePromise(id: string, note?: string) {
    setActionError(null);
    try {
      await api.post(`/finance/promises/${id}/review`, { approved: false, approvalNote: note });
      loadData();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Failed to refuse grace request.");
    }
  }

  async function sendReminder(id: string) {
    setGraceRequests(prev => prev.map(p => p.id === id ? { ...p, reminderSent: true } : p));
  }

  const getCurrentList = () => {
    if (activeTab === "requests") return activeRequests;
    if (activeTab === "expiring") return [...expiringSoon];
    return fulfilledRequests;
  };

  const getOverdueCount = () => expiringSoon.filter(p => new Date(p.promiseDate) < new Date()).length;

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Follow-up Queue"
        subtitle="Track grace requests, verify fulfilment, and send reminders before deadlines pass."
        breadcrumbs={["Finance", "Follow-up Queue"]}
      />

      {/* Alert cards */}
      {!isLoading && (
        <div className="grid gap-3 sm:grid-cols-3">
          {overdue > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
              <AlertTriangle size={16} className="mt-0.5 text-amber-700 shrink-0" />
              <div>
                <p className="body-font text-sm font-semibold text-amber-800">{overdue} grace request{overdue !== 1 ? "s" : ""} past due date</p>
                <p className="body-font text-xs text-amber-700 mt-0.5">Escalate — payment deadline has passed.</p>
              </div>
            </div>
          )}
          {activeRequests.length > 0 && (
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 flex items-start gap-3">
              <Clock3 size={16} className="mt-0.5 text-zinc-600 shrink-0" />
              <div>
                <p className="body-font text-sm font-semibold text-zinc-800">{activeRequests.length} grace request{activeRequests.length !== 1 ? "s" : ""} pending approval</p>
                <p className="body-font text-xs text-zinc-600 mt-0.5">Review parent requests or follow up on approved extensions.</p>
              </div>
            </div>
          )}
          {expiringSoon.length > 0 && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 flex items-start gap-3">
              <AlertTriangle size={16} className="mt-0.5 text-blue-700 shrink-0" />
              <div>
                <p className="body-font text-sm font-semibold text-blue-800">{expiringSoon.length} grace period{expiringSoon.length !== 1 ? "s" : ""} expiring soon</p>
                <p className="body-font text-xs text-blue-700 mt-0.5">Contact parents before deadline passes.</p>
              </div>
            </div>
          )}
        </div>
      )}

      {actionError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
          <X size={14} className="text-rose-600 shrink-0" />
          <p className="body-font text-xs font-semibold text-rose-700">{actionError}</p>
          <button onClick={() => setActionError(null)} className="ml-auto text-rose-400 hover:text-rose-600"><X size={12} /></button>
        </div>
      )}

      {/* Tab navigation */}
      <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
        {[
          { id: "requests", label: `Grace Requests (${activeRequests.length})` },
          { id: "expiring", label: `Expiring Soon (${expiringSoon.length})` },
          { id: "paid", label: `Cleared (${fulfilledRequests.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={cn(
              "px-4 py-2 body-font text-xs font-semibold transition-colors",
              activeTab === tab.id ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Grace Requests Table */}
      <SketchCard className="border border-zinc-200/70 bg-white">
        {isLoading ? (
          <p className="body-font text-xs text-zinc-400 py-6 text-center">Loading...</p>
        ) : getCurrentList().length === 0 ? (
          <div className="flex flex-col items-center py-8 text-center">
            <Clock3 size={20} className="text-zinc-300 mb-3" />
            <p className="body-font text-sm font-semibold text-zinc-600">No items in this view</p>
            <p className="body-font text-xs text-zinc-400 mt-1">
              {activeTab === "requests" && "No grace requests pending approval."}
              {activeTab === "expiring" && "No grace periods expiring within 3 days."}
              {activeTab === "paid" && "No fulfilled grace periods."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full body-font text-sm text-left">
              <thead>
                <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                  <th className="pb-3 pr-5">Student / Parent</th>
                  <th className="pb-3 pr-5">Class</th>
                  <th className="pb-3 pr-5">Fee Item</th>
                  <th className="pb-3 pr-5 text-right">Outstanding</th>
                  <th className="pb-3 pr-5">Promised By</th>
                  <th className="pb-3 pr-5">Notes</th>
                  <th className="pb-3 pr-5">Status</th>
                  <th className="pb-3 w-40" />
                </tr>
              </thead>
              <tbody>
                {getCurrentList().map((p) => (
                  <tr key={p.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors">
                    <td className="py-3 pr-5">
                      <p className="font-semibold text-[#1A1020]">{p.studentName}</p>
                      <p className="text-xs text-zinc-400">{p.parentName} &middot; {p.parentPhone}</p>
                    </td>
                    <td className="py-3 pr-5 text-zinc-600">{p.classroomName}</td>
                    <td className="py-3 pr-5 text-zinc-600">{p.feeItemName}</td>
                    <td className="py-3 pr-5 text-right font-semibold text-[#1A1020]">{fmtAmt(p.amountOutstanding, p.currency)}</td>
                    <td className="py-3 pr-5 text-zinc-600">{fmtDate(p.promiseDate)}</td>
                    <td className="py-3 pr-5 text-zinc-500 max-w-48 truncate" title={p.notes}>{p.notes || "—"}</td>
                    <td className="py-3 pr-5">
                      <PromiseStatusBadge status={p.status} />
                    </td>
                    <td className="py-3">
                      {activeTab === "requests" && p.status === "ACTIVE" && (
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => approvePromise(p.id)}
                            className="body-font text-[11px] font-semibold text-emerald-700 border border-emerald-200 bg-emerald-50 rounded-lg px-2 py-1 hover:bg-emerald-100 transition-colors"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => refusePromise(p.id)}
                            className="body-font text-[11px] font-semibold text-rose-700 border border-rose-200 bg-rose-50 rounded-lg px-2 py-1 hover:bg-rose-100 transition-colors"
                          >
                            Refuse
                          </button>
                        </div>
                      )}
                      {activeTab === "expiring" && (
                        <button
                          onClick={() => sendReminder(p.id)}
                          disabled={p.reminderSent}
                          className={cn(
                            "inline-flex items-center gap-1 body-font text-[11px] font-semibold rounded-lg px-2 py-1 transition-colors",
                            p.reminderSent
                              ? "border-zinc-200 bg-zinc-50 text-zinc-300 cursor-default"
                              : "border-zinc-200 text-zinc-500 hover:bg-zinc-50",
                          )}
                        >
                          <Send size={10} />
                          {p.reminderSent ? "Reminded" : "Remind"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SketchCard>
    </div>
  );
}