"use client";

import { useEffect, useState } from "react";
import { Bell, Mail, MessageSquareText, Plus, Send, Trash2 } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import type { Invoice } from "@/lib/finance";
import { getSections, type Section } from "@/lib/classrooms";

// --- Types ---

type FeeCategory = "Tuition" | "Activity" | "Trip" | "Exam" | "Uniform" | "Other";
type FeeItem = {
  id: string; name: string; category: FeeCategory; amount: number;
  currency: string; dueDate: string; targetSectionIds: string[];
  description: string; isActive: boolean;
};
type NotifChannel = "sms" | "email" | "both";
type SentNotif = { id: string; channel: NotifChannel; subject: string; recipients: number; sentAt: string; deliveredCount: number; };

// --- Constants & helpers ---

const FEE_CATEGORIES: FeeCategory[] = ["Tuition", "Activity", "Trip", "Exam", "Uniform", "Other"];
const CAT_CLS: Record<FeeCategory, string> = {
  Tuition: "border-[#427AB5]/20 bg-[#EEF4FB] text-[#427AB5]",
  Activity: "border-purple-200 bg-purple-50 text-purple-700",
  Trip: "border-teal-200 bg-teal-50 text-teal-700",
  Exam: "border-amber-200 bg-amber-50 text-amber-700",
  Uniform: "border-zinc-200 bg-zinc-50 text-zinc-600",
  Other: "border-zinc-200 bg-zinc-50 text-zinc-500",
};

function fmtAmt(n: number, cur = "RWF") { return `${n.toLocaleString()} ${cur}`; }
function fmtDate(d: string) { return new Date(`${d}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
function fmtDateTime(d: string) { return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }

function invoiceToFeeItem(inv: Invoice): FeeItem {
  return {
    id: inv.id,
    name: inv.feeDescription,
    category: "Tuition",
    amount: inv.amount,
    currency: "RWF",
    dueDate: inv.dueDate,
    targetSectionIds: [],
    description: `Invoice #${inv.invoiceNumber} — ${inv.studentName}`,
    isActive: inv.status !== "CANCELLED" && inv.status !== "PAID",
  };
}

function CatBadge({ c }: { c: FeeCategory }) {
  return <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 body-font text-[11px] font-semibold", CAT_CLS[c])}>{c}</span>;
}

function PhoneIcon({ size = 14, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M22 16.92V20a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.86 19.86 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3.09a2 2 0 0 1 2 1.72c.12.9.34 1.78.65 2.63a2 2 0 0 1-.45 2.11L8.1 9.91a16 16 0 0 0 6 6l1.45-1.3a2 2 0 0 1 2.11-.45c.85.31 1.73.53 2.63.65A2 2 0 0 1 22 16.92Z" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

// --- Page ---

export default function FinanceRemindersPage() {
  const [feeItems, setFeeItems] = useState<FeeItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFeeForm, setShowFeeForm] = useState(false);
  const [feeDraft, setFeeDraft] = useState<Omit<FeeItem, "id" | "isActive">>({
    name: "", category: "Tuition", amount: 0, currency: "RWF", dueDate: "", targetSectionIds: [], description: "",
  });

  const [sentNotifs, setSentNotifs] = useState<SentNotif[]>([]);
  const [showNotifForm, setShowNotifForm] = useState(false);
  const [draft, setDraft] = useState({
    recipientType: "all" as "all" | "overdue" | "class",
    sectionIds: [] as string[],
    channel: "both" as NotifChannel,
    subject: "",
    message: "",
  });

  useEffect(() => {
    Promise.all([
      api.get<Invoice[]>("/finance/invoices", { status: "OVERDUE", page: 1, limit: 200 }),
      getSections(),
    ]).then(([invRes, secRes]) => {
      const invoices = (invRes as unknown as { data: Invoice[] }).data ?? [];
      // Deduplicate fee items by feeDescription
      const seen = new Set<string>();
      const items: FeeItem[] = [];
      for (const inv of invoices) {
        if (!seen.has(inv.feeDescription)) {
          seen.add(inv.feeDescription);
          items.push(invoiceToFeeItem(inv));
        }
      }
      setFeeItems(items);
      setSections(secRes.items ?? []);
    }).catch(() => {}).finally(() => setIsLoading(false));
  }, []);

  function createFeeItem() {
    if (!feeDraft.name || !feeDraft.dueDate || feeDraft.amount <= 0) return;
    setFeeItems((prev) => [{ ...feeDraft, id: `fi-${Date.now()}`, isActive: true }, ...prev]);
    setFeeDraft({ name: "", category: "Tuition", amount: 0, currency: "RWF", dueDate: "", targetSectionIds: [], description: "" });
    setShowFeeForm(false);
  }

  function toggleFeeActive(id: string) { setFeeItems((prev) => prev.map((f) => f.id === id ? { ...f, isActive: !f.isActive } : f)); }
  function deleteFeeItem(id: string) { setFeeItems((prev) => prev.filter((f) => f.id !== id)); }

  function send() {
    if (!draft.subject || !draft.message) return;
    const count = draft.recipientType === "all" ? feeItems.length * 2 : draft.recipientType === "overdue" ? feeItems.filter((f) => f.isActive).length : draft.sectionIds.length * 4;
    setSentNotifs((prev) => [{ id: `n-${Date.now()}`, channel: draft.channel, subject: draft.subject, recipients: count, sentAt: new Date().toISOString(), deliveredCount: Math.round(count * 0.95) }, ...prev]);
    setDraft({ recipientType: "all", sectionIds: [], channel: "both", subject: "", message: "" });
    setShowNotifForm(false);
  }

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Fee Reminders"
        subtitle="Manage fee items and send payment reminders to parents via SMS, email, or both."
        breadcrumbs={["Finance", "Fee Reminders"]}
        actions={
          <button onClick={() => setShowNotifForm((v) => !v)} className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
            <Bell size={13} /> Compose Reminder
          </button>
        }
      />

      {showNotifForm && (
        <SketchCard className="border border-zinc-200/70 bg-white">
          <p className="body-font text-xs font-semibold text-zinc-700 mb-4">New Notification</p>
          <div className="space-y-4">
            <div>
              <label className="body-font text-xs text-zinc-500 block mb-1.5">Recipients</label>
              <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden mb-3">
                {([{ id: "all", label: "All with balances" }, { id: "overdue", label: "Overdue only" }, { id: "class", label: "By class" }] as const).map(({ id, label }) => (
                  <button key={id} onClick={() => setDraft((d) => ({ ...d, recipientType: id }))}
                    className={cn("px-3 py-2 body-font text-xs font-semibold transition-colors", draft.recipientType === id ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50")}
                  >{label}</button>
                ))}
              </div>
              {draft.recipientType === "class" && (
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {sections.map((s) => (
                    <button key={s.id}
                      onClick={() => setDraft((d) => ({ ...d, sectionIds: d.sectionIds.includes(s.id) ? d.sectionIds.filter((id) => id !== s.id) : [...d.sectionIds, s.id] }))}
                      className={cn("body-font text-[11px] font-semibold rounded-lg border px-2 py-1 transition-colors", draft.sectionIds.includes(s.id) ? "border-[#427AB5] bg-[#427AB5] text-white" : "border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50")}
                    >{s.name}</button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-[auto_1fr]">
              <div>
                <label className="body-font text-xs text-zinc-500 block mb-1.5">Channel</label>
                <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
                  {([{ id: "sms", label: "SMS" }, { id: "email", label: "Email" }, { id: "both", label: "Both" }] as const).map(({ id, label }) => (
                    <button key={id} onClick={() => setDraft((d) => ({ ...d, channel: id }))}
                      className={cn("px-3 py-2 body-font text-xs font-semibold transition-colors", draft.channel === id ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50")}
                    >{label}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">Subject</label>
                <input value={draft.subject} onChange={(e) => setDraft((d) => ({ ...d, subject: e.target.value }))} placeholder="e.g. Reminder: Term 2 fees due June 15" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
              </div>
            </div>
            <div>
              <label className="body-font text-xs text-zinc-500 block mb-1.5">Message</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {["{parent_name}", "{student_name}", "{amount}", "{due_date}", "{fee_name}"].map((v) => (
                  <button key={v} onClick={() => setDraft((d) => ({ ...d, message: d.message + v }))} className="body-font text-[10px] font-mono font-semibold border border-zinc-200 bg-white text-zinc-600 rounded px-1.5 py-0.5 hover:bg-zinc-100">{v}</button>
                ))}
              </div>
              <textarea value={draft.message} onChange={(e) => setDraft((d) => ({ ...d, message: e.target.value }))} rows={4} placeholder="Dear {parent_name}, this is a reminder that {student_name}'s {fee_name} of {amount} is due on {due_date}. Please ensure payment is made on time." className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300 resize-none" />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowNotifForm(false)} className="body-font text-xs text-zinc-400 border border-zinc-200 rounded-lg px-3 py-1.5">Cancel</button>
              <button onClick={send} className="inline-flex items-center gap-1.5 body-font text-xs text-white bg-[#1A1020] rounded-lg px-3 py-1.5">
                <Send size={12} /> Send Notification
              </button>
            </div>
          </div>
        </SketchCard>
      )}

      {/* Fee Items */}
      <SketchCard className="border border-zinc-200/70 bg-white">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="atlas-font text-base font-black text-[#1A1020]">Fee Items</p>
            <p className="body-font text-xs text-zinc-400 mt-0.5">
              {isLoading ? "Loading..." : `${feeItems.filter((f) => f.isActive).length} active · ${feeItems.filter((f) => !f.isActive).length} inactive · active items are visible to parents`}
            </p>
          </div>
          <button onClick={() => setShowFeeForm((v) => !v)} className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
            <Plus size={13} /> New Fee Item
          </button>
        </div>

        {showFeeForm && (
          <div className="mb-5 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4">
            <p className="body-font text-xs font-semibold text-zinc-700 mb-3">New Fee Item</p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div>
                <label className="body-font text-xs text-zinc-500">Name</label>
                <input value={feeDraft.name} onChange={(e) => setFeeDraft((d) => ({ ...d, name: e.target.value }))} placeholder="e.g. Term 3 Tuition" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">Category</label>
                <select value={feeDraft.category} onChange={(e) => setFeeDraft((d) => ({ ...d, category: e.target.value as FeeCategory }))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700">
                  {FEE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">Amount (RWF)</label>
                <input type="number" value={feeDraft.amount || ""} onChange={(e) => setFeeDraft((d) => ({ ...d, amount: parseInt(e.target.value) || 0 }))} placeholder="e.g. 150000" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">Due Date</label>
                <input type="date" value={feeDraft.dueDate} onChange={(e) => setFeeDraft((d) => ({ ...d, dueDate: e.target.value }))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700" />
              </div>
              <div className="sm:col-span-2">
                <label className="body-font text-xs text-zinc-500">Description <span className="text-zinc-400">(shown to parents)</span></label>
                <input value={feeDraft.description} onChange={(e) => setFeeDraft((d) => ({ ...d, description: e.target.value }))} placeholder="Brief description" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
              </div>
              <div className="sm:col-span-2">
                <label className="body-font text-xs text-zinc-500 block mb-1.5">Target Classes <span className="text-zinc-400">(empty = all classes)</span></label>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {sections.map((s) => (
                    <button key={s.id}
                      onClick={() => setFeeDraft((d) => ({ ...d, targetSectionIds: d.targetSectionIds.includes(s.id) ? d.targetSectionIds.filter((id) => id !== s.id) : [...d.targetSectionIds, s.id] }))}
                      className={cn("body-font text-[11px] font-semibold rounded-lg border px-2 py-1 transition-colors", feeDraft.targetSectionIds.includes(s.id) ? "border-[#427AB5] bg-[#427AB5] text-white" : "border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50")}
                    >{s.name}</button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button onClick={() => setShowFeeForm(false)} className="body-font text-xs text-zinc-400 border border-zinc-200 rounded-lg px-3 py-1.5">Cancel</button>
              <button onClick={createFeeItem} className="body-font text-xs text-white bg-[#1A1020] rounded-lg px-3 py-1.5">Create Fee Item</button>
            </div>
          </div>
        )}

        {isLoading ? (
          <p className="body-font text-xs text-zinc-400 py-4 text-center">Loading...</p>
        ) : feeItems.length === 0 ? (
          <p className="body-font text-xs text-zinc-400 py-6 text-center">No overdue fee items found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full body-font text-sm text-left">
              <thead>
                <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                  <th className="pb-3 pr-5">Fee Item</th>
                  <th className="pb-3 pr-5">Category</th>
                  <th className="pb-3 pr-5 text-right">Amount</th>
                  <th className="pb-3 pr-5">Due Date</th>
                  <th className="pb-3 pr-5">Classes</th>
                  <th className="pb-3 pr-5">Visible</th>
                  <th className="pb-3 w-6" />
                </tr>
              </thead>
              <tbody>
                {feeItems.map((item) => (
                  <tr key={item.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors">
                    <td className="py-3 pr-5">
                      <p className="font-semibold text-[#1A1020]">{item.name}</p>
                      {item.description && <p className="text-xs text-zinc-400 mt-0.5 max-w-52 truncate">{item.description}</p>}
                    </td>
                    <td className="py-3 pr-5"><CatBadge c={item.category} /></td>
                    <td className="py-3 pr-5 text-right font-semibold text-[#1A1020]">{fmtAmt(item.amount, item.currency)}</td>
                    <td className="py-3 pr-5 text-zinc-600">{fmtDate(item.dueDate)}</td>
                    <td className="py-3 pr-5 text-zinc-500 text-xs">{item.targetSectionIds.length === 0 ? "All classes" : `${item.targetSectionIds.length} class${item.targetSectionIds.length !== 1 ? "es" : ""}`}</td>
                    <td className="py-3 pr-5">
                      <button onClick={() => toggleFeeActive(item.id)}
                        className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 body-font text-[11px] font-semibold transition-colors", item.isActive ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "border-zinc-200 bg-zinc-50 text-zinc-400 hover:bg-zinc-100")}
                      >{item.isActive ? "Active" : "Inactive"}</button>
                    </td>
                    <td className="py-3"><button onClick={() => deleteFeeItem(item.id)} className="text-zinc-300 hover:text-rose-500 transition-colors"><Trash2 size={13} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SketchCard>

      {/* Channel performance */}
      <SketchCard className="border border-zinc-200/70 bg-white">
        <p className="atlas-font text-base font-black text-[#1A1020] mb-4">Reminder Performance</p>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            { channel: "SMS", Icon: MessageSquareText, sent: 34, delivered: 31, response: "12 replied" },
            { channel: "Email", Icon: Mail, sent: 49, delivered: 48, response: "18 replied" },
            { channel: "Call tasks", Icon: PhoneIcon, sent: 9, delivered: 9, response: "5 completed" },
          ].map((item) => (
            <div key={item.channel} className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
              <div className="flex items-center gap-2 text-zinc-700">
                <item.Icon size={14} />
                <p className="body-font text-xs uppercase tracking-wide text-zinc-500">{item.channel}</p>
              </div>
              <p className="atlas-font mt-1 text-lg font-black text-[#1A1020]">{item.sent} sent</p>
              <p className="body-font text-sm text-zinc-600">{item.delivered} delivered</p>
              <p className="body-font text-sm text-zinc-600">{item.response}</p>
            </div>
          ))}
        </div>
      </SketchCard>

      {/* Sent history */}
      <SketchCard className="border border-zinc-200/70 bg-white">
        <p className="atlas-font text-base font-black text-[#1A1020] mb-4">Sent History</p>
        {sentNotifs.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-center">
            <Bell size={20} className="text-zinc-300 mb-3" />
            <p className="body-font text-sm text-zinc-500">No notifications sent yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full body-font text-sm text-left">
              <thead>
                <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                  <th className="pb-3 pr-5">Subject</th>
                  <th className="pb-3 pr-5">Channel</th>
                  <th className="pb-3 pr-5 text-right">Sent</th>
                  <th className="pb-3 pr-5 text-right">Delivered</th>
                  <th className="pb-3">When</th>
                </tr>
              </thead>
              <tbody>
                {sentNotifs.map((n) => (
                  <tr key={n.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors">
                    <td className="py-3 pr-5 font-semibold text-[#1A1020]">{n.subject}</td>
                    <td className="py-3 pr-5">
                      <span className="inline-flex items-center gap-1.5 body-font text-[11px] font-semibold border border-zinc-200 bg-zinc-50 text-zinc-600 rounded-full px-2.5 py-0.5">
                        {n.channel === "sms" ? <MessageSquareText size={10} /> : n.channel === "email" ? <Mail size={10} /> : <Bell size={10} />}
                        {n.channel === "both" ? "SMS + Email" : n.channel.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 pr-5 text-right text-zinc-600">{n.recipients}</td>
                    <td className="py-3 pr-5 text-right">
                      <span className={n.deliveredCount === n.recipients ? "font-semibold text-emerald-700" : "font-semibold text-amber-700"}>{n.deliveredCount}</span>
                      <span className="text-zinc-400 text-xs"> / {n.recipients}</span>
                    </td>
                    <td className="py-3 text-zinc-500">{fmtDateTime(n.sentAt)}</td>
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
