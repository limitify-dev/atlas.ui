"use client";

import { useState } from "react";
import { AlertTriangle, CheckCheck, CheckCircle2, Clock3 } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { cn } from "@/lib/utils";

type PromiseToPay = {
  id: string; balanceId: string; studentName: string; parentName: string;
  parentPhone: string; classroomName: string; feeItemName: string;
  amountDue: number; currency: string; promiseDate: string;
  notes: string; fulfilled: boolean; reminderSent: boolean;
};

const SEED_PROMISES: PromiseToPay[] = [
  { id: "pr1", balanceId: "b6", studentName: "Cecile Mukamuganga", parentName: "Pierre Mukamuganga", parentPhone: "+250 788 006 789", classroomName: "S4 MCB", feeItemName: "Science Museum Trip", amountDue: 15000, currency: "RWF", promiseDate: "2026-06-08", notes: "Will pay via bank transfer by Friday.", fulfilled: false, reminderSent: true },
  { id: "pr2", balanceId: "b4", studentName: "Claude Nsengimana", parentName: "Paul Nsengimana", parentPhone: "+250 788 004 567", classroomName: "P2 A", feeItemName: "Term 2 Tuition", amountDue: 150000, currency: "RWF", promiseDate: "2026-06-12", notes: "Will pay after salary on the 10th.", fulfilled: false, reminderSent: false },
  { id: "pr3", balanceId: "b1", studentName: "Eric Ndayisaba", parentName: "Jean Ndayisaba", parentPhone: "+250 788 001 234", classroomName: "P1 A", feeItemName: "Term 2 Tuition", amountDue: 150000, currency: "RWF", promiseDate: "2026-05-30", notes: "Confirmed payment via bank slip.", fulfilled: true, reminderSent: true },
];

function fmtAmt(n: number, cur = "RWF") { return `${n.toLocaleString()} ${cur}`; }
function fmtDate(d: string) { return new Date(`${d}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }

export default function FinanceFollowUpPage() {
  const [promises, setPromises] = useState<PromiseToPay[]>(SEED_PROMISES);
  const [filter, setFilter] = useState<"pending" | "all" | "fulfilled">("pending");

  const filtered = filter === "pending" ? promises.filter(p => !p.fulfilled) : filter === "fulfilled" ? promises.filter(p => p.fulfilled) : promises;

  function fulfill(id: string) { setPromises(prev => prev.map(p => p.id === id ? { ...p, fulfilled: true } : p)); }
  function sendReminder(id: string) { setPromises(prev => prev.map(p => p.id === id ? { ...p, reminderSent: true } : p)); }

  const overdue = promises.filter(p => !p.fulfilled && new Date(`${p.promiseDate}T00:00:00`) < new Date()).length;
  const pending = promises.filter(p => !p.fulfilled).length;
  const cleared = promises.filter(p => p.fulfilled).length;

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Follow-up Queue"
        subtitle="Track payment promises, verify fulfilment, and send reminders before deadlines pass."
        breadcrumbs={["Finance", "Follow-up Queue"]}
      />

      {/* Alert cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        {overdue > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
            <AlertTriangle size={16} className="mt-0.5 text-amber-700 shrink-0" />
            <div>
              <p className="body-font text-sm font-semibold text-amber-800">{overdue} promise{overdue !== 1 ? "s" : ""} past due date</p>
              <p className="body-font text-xs text-amber-700 mt-0.5">Escalate — payment deadline has passed.</p>
            </div>
          </div>
        )}
        {pending > 0 && (
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 flex items-start gap-3">
            <Clock3 size={16} className="mt-0.5 text-zinc-600 shrink-0" />
            <div>
              <p className="body-font text-sm font-semibold text-zinc-800">{pending} promise{pending !== 1 ? "s" : ""} awaiting verification</p>
              <p className="body-font text-xs text-zinc-600 mt-0.5">Confirm posted payments before due date rollover.</p>
            </div>
          </div>
        )}
        {cleared > 0 && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3">
            <CheckCircle2 size={16} className="mt-0.5 text-emerald-700 shrink-0" />
            <div>
              <p className="body-font text-sm font-semibold text-emerald-800">{cleared} balance{cleared !== 1 ? "s" : ""} fully cleared</p>
              <p className="body-font text-xs text-emerald-700 mt-0.5">Auto-close reminders and notify parents.</p>
            </div>
          </div>
        )}
      </div>

      {/* Promise list */}
      <SketchCard className="border border-zinc-200/70 bg-white">
        <div className="flex items-center justify-between mb-4">
          <p className="atlas-font text-base font-black text-[#1A1020]">Payment Promises</p>
          <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
            {(["pending", "all", "fulfilled"] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)} className={cn("px-3 py-2 body-font text-xs font-semibold transition-colors capitalize", filter === f ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50")}>{f}</button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-center">
            <Clock3 size={20} className="text-zinc-300 mb-3" />
            <p className="body-font text-sm font-semibold text-zinc-600">No promises in this view</p>
            <p className="body-font text-xs text-zinc-400 mt-1">Log a promise from Outstanding Payments.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full body-font text-sm text-left">
              <thead>
                <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                  <th className="pb-3 pr-5">Student / Parent</th>
                  <th className="pb-3 pr-5">Class</th>
                  <th className="pb-3 pr-5">Fee Item</th>
                  <th className="pb-3 pr-5 text-right">Amount</th>
                  <th className="pb-3 pr-5">Promise Date</th>
                  <th className="pb-3 pr-5">Notes</th>
                  <th className="pb-3 pr-5">Status</th>
                  <th className="pb-3 w-36" />
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors">
                    <td className="py-3 pr-5">
                      <p className="font-semibold text-[#1A1020]">{p.studentName}</p>
                      <p className="text-xs text-zinc-400">{p.parentName} &middot; {p.parentPhone}</p>
                    </td>
                    <td className="py-3 pr-5 text-zinc-600">{p.classroomName}</td>
                    <td className="py-3 pr-5 text-zinc-600">{p.feeItemName}</td>
                    <td className="py-3 pr-5 text-right font-semibold text-[#1A1020]">{fmtAmt(p.amountDue, p.currency)}</td>
                    <td className="py-3 pr-5 text-zinc-600">{fmtDate(p.promiseDate)}</td>
                    <td className="py-3 pr-5 text-zinc-500 max-w-40 truncate" title={p.notes}>{p.notes || "—"}</td>
                    <td className="py-3 pr-5">
                      {p.fulfilled ? (
                        <span className="inline-flex items-center gap-1 body-font text-[11px] font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 rounded-full px-2.5 py-0.5">
                          <CheckCheck size={10} /> Fulfilled
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 body-font text-[11px] font-semibold border border-amber-200 bg-amber-50 text-amber-700 rounded-full px-2.5 py-0.5">
                          <Clock3 size={10} /> Pending
                        </span>
                      )}
                    </td>
                    <td className="py-3">
                      {!p.fulfilled && (
                        <div className="flex gap-1.5">
                          <button onClick={() => fulfill(p.id)} className="body-font text-[11px] font-semibold text-emerald-700 border border-emerald-200 bg-emerald-50 rounded-lg px-2 py-1 hover:bg-emerald-100 transition-colors">Mark Paid</button>
                          <button onClick={() => sendReminder(p.id)} disabled={p.reminderSent} className={cn("body-font text-[11px] font-semibold border rounded-lg px-2 py-1 transition-colors", p.reminderSent ? "border-zinc-200 bg-zinc-50 text-zinc-300 cursor-default" : "border-zinc-200 text-zinc-500 hover:bg-zinc-50")}>
                            {p.reminderSent ? "Reminded" : "Remind"}
                          </button>
                        </div>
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
