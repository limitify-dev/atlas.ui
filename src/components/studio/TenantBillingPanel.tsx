"use client";

import { useEffect, useState, useCallback } from "react";
import {
  CreditCard,
  Plus,
  History,
  Ban,
  RotateCcw,
  Clock,
  ShieldAlert,
  Trash2,
  FileText,
  X,
} from "lucide-react";
import {
  billingApi,
  PAYMENT_METHODS,
  CURRENCIES,
  formatCurrency,
  formatDate,
  toDateInput,
  type TenantSubState,
  type PaymentRecord,
  type AuditEntry,
} from "@/lib/billing";
import { SubscriptionStatusBadge } from "./SubscriptionStatusBadge";

function daysLeft(d?: string | null) {
  if (!d) return null;
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
}

export default function TenantBillingPanel({
  tenantId,
}: {
  tenantId: string;
}) {
  const [state, setState] = useState<TenantSubState | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"overview" | "history" | "audit">("overview");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, p, a] = await Promise.all([
        billingApi.getTenantState(tenantId),
        billingApi.listPayments(tenantId, { limit: 50 }),
        billingApi.getAuditLog(tenantId, { limit: 30 }),
      ]);
      setState(s.data);
      setPayments(p.data.items);
      setAudit(a.data.items);
    } catch {
      setError("Failed to load billing data.");
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="bg-white border border-zinc-100 rounded-xl p-6 animate-pulse space-y-3">
        <div className="h-5 w-40 bg-zinc-100 rounded" />
        <div className="h-20 bg-zinc-100 rounded" />
      </div>
    );
  }

  if (!state) {
    return (
      <div className="bg-white border border-zinc-100 rounded-xl p-6 body-font text-sm text-rose-500">
        {error ?? "Subscription data unavailable."}
      </div>
    );
  }

  const remaining = daysLeft(state.currentPeriodEnd);
  const inGrace = state.computed.isInGrace;

  return (
    <div className="bg-white border border-zinc-100 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-100">
        <div className="flex items-center gap-2">
          <CreditCard size={13} className="text-zinc-300" />
          <span className="body-font text-xs font-semibold text-zinc-600 uppercase tracking-wider">
            Billing &amp; Subscription
          </span>
        </div>
        <SubscriptionStatusBadge status={state.subscriptionStatus} />
      </div>

      <div className="px-5 py-4 space-y-4">
        {/* Period + remaining */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="body-font text-[10px] text-zinc-400 uppercase tracking-wider mb-1">
              Current Period
            </p>
            <p className="body-font text-sm text-zinc-700">
              {formatDate(state.currentPeriodStart)} → {formatDate(state.currentPeriodEnd)}
            </p>
          </div>
          <div>
            <p className="body-font text-[10px] text-zinc-400 uppercase tracking-wider mb-1">
              Days Remaining
            </p>
            {remaining === null ? (
              <p className="body-font text-sm text-zinc-400">—</p>
            ) : remaining < 0 ? (
              <p className="body-font text-sm font-semibold text-rose-600">
                {Math.abs(remaining)}d ago
              </p>
            ) : (
              <p
                className={`body-font text-sm font-semibold ${
                  remaining <= 7 ? "text-amber-600" : "text-zinc-700"
                }`}
              >
                {remaining}d left
              </p>
            )}
          </div>
          <div>
            <p className="body-font text-[10px] text-zinc-400 uppercase tracking-wider mb-1">
              Grace Period
            </p>
            <p className="body-font text-sm text-zinc-700">
              {state.gracePeriodDays} days
              {inGrace && (
                <span className="ml-1 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600">
                  <Clock size={10} /> in grace
                </span>
              )}
            </p>
          </div>
          <div>
            <p className="body-font text-[10px] text-zinc-400 uppercase tracking-wider mb-1">
              Plan
            </p>
            <p className="body-font text-sm text-zinc-700">
              {state.subscriptionPlan ?? "—"}
            </p>
          </div>
        </div>

        {state.suspendedManually && (
          <div className="flex items-start gap-2 rounded-lg bg-zinc-50 border border-zinc-200 px-3 py-2">
            <Ban size={14} className="text-zinc-500 mt-0.5 shrink-0" />
            <p className="body-font text-xs text-zinc-600">
              Manually suspended — overrides the date-based status.{" "}
              {state.suspensionReason && (
                <span className="text-zinc-400">Reason: {state.suspensionReason}</span>
              )}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <LogPaymentButton tenantId={tenantId} currentEnd={state.currentPeriodEnd} onDone={load} />
          <ExtendButton tenantId={tenantId} currentEnd={state.currentPeriodEnd} onDone={load} />
          <GraceButton tenantId={tenantId} currentDays={state.gracePeriodDays} onDone={load} />
          {state.suspendedManually ? (
            <ReactivateButton tenantId={tenantId} onDone={load} />
          ) : (
            <SuspendButton tenantId={tenantId} onDone={load} />
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-zinc-100 -mx-5 px-5">
          {(
            [
              ["overview", "Overview", History],
              ["history", `Payments (${payments.length})`, CreditCard],
              ["audit", `Audit (${audit.length})`, FileText],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 body-font text-xs font-medium border-b-2 -mb-px transition-colors ${
                tab === key
                  ? "border-[#0F0A18] text-[#0F0A18]"
                  : "border-transparent text-zinc-400 hover:text-zinc-600"
              }`}
            >
              <Icon size={11} /> {label}
            </button>
          ))}
        </div>

        {tab === "overview" && (
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Total Logged" value={formatCurrency(
              payments.reduce((s, p) => s + parseFloat(p.amount), 0),
              payments[0]?.currency ?? "USD",
            )} />
            <Stat label="Last Payment" value={
              payments[0] ? formatDate(payments[0].paymentDate) : "—"
            } />
          </div>
        )}

        {tab === "history" && (
          <PaymentsTable tenantId={tenantId} payments={payments} onDelete={load} />
        )}

        {tab === "audit" && <AuditTable entries={audit} />}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-zinc-50 px-3 py-2.5">
      <p className="body-font text-[10px] text-zinc-400 uppercase tracking-wider mb-1">{label}</p>
      <p className="atlas-font text-base font-black text-[#1A1020]">{value}</p>
    </div>
  );
}

function PaymentsTable({
  tenantId,
  payments,
  onDelete,
}: {
  tenantId: string;
  payments: PaymentRecord[];
  onDelete: () => void;
}) {
  if (payments.length === 0) {
    return (
      <div className="py-8 text-center">
        <CreditCard size={26} className="mx-auto text-zinc-200 mb-2" />
        <p className="body-font text-sm text-zinc-400">No payments logged yet.</p>
      </div>
    );
  }
  return (
    <div className="overflow-x-auto -mx-1">
      <table className="w-full body-font text-xs text-left">
        <thead>
          <tr className="text-zinc-400 border-b border-zinc-100">
            <th className="px-2 py-2 font-medium">Date</th>
            <th className="px-2 py-2 font-medium">Amount</th>
            <th className="px-2 py-2 font-medium">Method</th>
            <th className="px-2 py-2 font-medium">Coverage</th>
            <th className="px-2 py-2 font-medium">Ref</th>
            <th className="px-2 py-2 font-medium"></th>
          </tr>
        </thead>
        <tbody>
          {payments.map((p) => (
            <tr key={p.id} className="border-t border-zinc-50 hover:bg-zinc-50/50">
              <td className="px-2 py-2.5 text-zinc-600">{formatDate(p.paymentDate)}</td>
              <td className="px-2 py-2.5 font-semibold text-[#1A1020]">
                {formatCurrency(p.amount, p.currency)}
              </td>
              <td className="px-2 py-2.5 text-zinc-500">
                {p.paymentMethod.replace("_", " ").toLowerCase()}
              </td>
              <td className="px-2 py-2.5 text-zinc-400">
                {formatDate(p.periodStart)} → {formatDate(p.periodEnd)}
              </td>
              <td className="px-2 py-2.5 text-zinc-400 font-mono">{p.referenceNumber ?? "—"}</td>
              <td className="px-2 py-2.5 text-right">
                <button
                  onClick={async () => {
                    if (!window.confirm("Delete this payment? The tenant period will be recalculated."))
                      return;
                    await billingApi.deletePayment(tenantId, p.id);
                    onDelete();
                  }}
                  title="Delete payment"
                  className="text-zinc-300 hover:text-rose-500 transition-colors"
                >
                  <Trash2 size={12} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Human-readable summary of an audit entry's `details` JSON, which varies by action type. */
function describeDetails(details?: Record<string, unknown> | null): string | null {
  if (!details) return null;
  const d = details as Record<string, any>;

  if (typeof d.reason === "string" && d.reason.trim()) {
    return `Reason: ${d.reason}`;
  }
  if (d.amount !== undefined) {
    return `${formatCurrency(d.amount, d.currency ?? "USD")}${d.periodEnd ? ` · covers through ${formatDate(d.periodEnd)}` : ""}`;
  }
  if (d.newGraceDays !== undefined) {
    return `${d.previousGraceDays ?? "—"} → ${d.newGraceDays} days`;
  }
  if (d.periodEnd) {
    return `New period end: ${formatDate(d.periodEnd)}`;
  }
  if (d.previousStatus || d.newStatus) {
    return `${d.previousStatus ?? "—"} → ${d.newStatus ?? "—"}`;
  }
  return null;
}

function AuditTable({ entries }: { entries: AuditEntry[] }) {
  if (entries.length === 0) {
    return (
      <div className="py-8 text-center">
        <FileText size={26} className="mx-auto text-zinc-200 mb-2" />
        <p className="body-font text-sm text-zinc-400">No audit entries yet.</p>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-zinc-50">
      {entries.map((e) => {
        const detail = describeDetails(e.details);
        return (
          <li key={e.id} className="py-2.5 flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#7BA7D4] shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="body-font text-xs text-[#1A1020] font-medium">
                {e.action.replace(/_/g, " ").toLowerCase()}
              </p>
              {detail && (
                <p className="body-font text-xs text-zinc-600 mt-0.5">{detail}</p>
              )}
              <p className="body-font text-[10px] text-zinc-400 mt-0.5">
                {formatDate(e.createdAt)} · {e.performedBy?.name ?? "System"}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// ── Action buttons + modals ────────────────────────────────────────────────

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
          <h3 className="atlas-font text-base font-black text-[#1A1020]">{title}</h3>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-700">
            <X size={16} />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

const fieldCls =
  "w-full body-font text-sm text-[#1A1020] bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#7BA7D4]/40";

function LogPaymentButton({
  tenantId,
  currentEnd,
  onDone,
}: {
  tenantId: string;
  currentEnd?: string | null;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("RWF");
  const [paymentDate, setPaymentDate] = useState(toDateInput(new Date().toISOString()));
  const [method, setMethod] = useState("BANK_TRANSFER");
  const [durationMonths, setDurationMonths] = useState(1);
  const [periodEnd, setPeriodEnd] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  function suggestEnd() {
    const base = currentEnd ? new Date(currentEnd) : new Date();
    const d = new Date(base);
    d.setMonth(d.getMonth() + durationMonths);
    return toDateInput(d.toISOString());
  }

  async function submit() {
    setSaving(true);
    setErr(null);
    try {
      await billingApi.logPayment(tenantId, {
        amount: parseFloat(amount),
        currency,
        paymentDate,
        periodStart: currentEnd ?? paymentDate,
        periodEnd: periodEnd || suggestEnd(),
        paymentMethod: method,
        referenceNumber: reference || undefined,
        notes: notes || undefined,
      });
      setOpen(false);
      setAmount("");
      onDone();
    } catch (e) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErr(msg ?? "Failed to log payment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        onClick={() => {
          setPeriodEnd(suggestEnd());
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F0A18] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-90"
      >
        <Plus size={12} /> Log Payment
      </button>
      {open && (
        <ModalShell title="Log Payment" onClose={() => setOpen(false)}>
          {err && <p className="body-font text-xs text-rose-600 mb-3">{err}</p>}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="body-font text-[11px] text-zinc-400">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className={fieldCls}
                  placeholder="299.00"
                />
              </div>
              <div>
                <label className="body-font text-[11px] text-zinc-400">Currency</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={fieldCls}>
                  {CURRENCIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="body-font text-[11px] text-zinc-400">Payment Date</label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="body-font text-[11px] text-zinc-400">Method</label>
                <select value={method} onChange={(e) => setMethod(e.target.value)} className={fieldCls}>
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m.replace("_", " ").toLowerCase()}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="body-font text-[11px] text-zinc-400">
                  Duration (months) → suggests end
                </label>
                <input
                  type="number"
                  min={1}
                  value={durationMonths}
                  onChange={(e) => {
                    setDurationMonths(Math.max(1, parseInt(e.target.value) || 1));
                    setPeriodEnd(suggestEnd());
                  }}
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="body-font text-[11px] text-zinc-400">
                  New Period End (editable)
                </label>
                <input
                  type="date"
                  value={periodEnd}
                  onChange={(e) => setPeriodEnd(e.target.value)}
                  className={fieldCls}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="body-font text-[11px] text-zinc-400">Reference #</label>
                <input
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className={fieldCls}
                  placeholder="INV-001"
                />
              </div>
              <div>
                <label className="body-font text-[11px] text-zinc-400">Notes</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={fieldCls}
                />
              </div>
            </div>
            <button
              disabled={saving}
              onClick={submit}
              className="w-full rounded-lg bg-[#0F0A18] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving…" : "Log Payment & Extend"}
            </button>
          </div>
        </ModalShell>
      )}
    </>
  );
}

function ExtendButton({
  tenantId,
  currentEnd,
  onDone,
}: {
  tenantId: string;
  currentEnd?: string | null;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [periodEnd, setPeriodEnd] = useState("");
  const [reason, setReason] = useState("");

  async function submit() {
    setSaving(true);
    setErr(null);
    try {
      await billingApi.extend(tenantId, {
        periodEnd,
        reason: reason || undefined,
      });
      setOpen(false);
      onDone();
    } catch (e) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErr(msg ?? "Failed to extend.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        onClick={() => {
          const base = currentEnd ? new Date(currentEnd) : new Date();
          base.setMonth(base.getMonth() + 1);
          setPeriodEnd(toDateInput(base.toISOString()));
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs font-medium text-zinc-600 hover:bg-zinc-50"
      >
        <Clock size={12} /> Extend
      </button>
      {open && (
        <ModalShell title="Extend Subscription" onClose={() => setOpen(false)}>
          {err && <p className="body-font text-xs text-rose-600 mb-3">{err}</p>}
          <div className="space-y-3">
            <div>
              <label className="body-font text-[11px] text-zinc-400">New Period End</label>
              <input
                type="date"
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                className={fieldCls}
              />
            </div>
            <div>
              <label className="body-font text-[11px] text-zinc-400">Reason (optional)</label>
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className={fieldCls}
                placeholder="Comp / adjustment"
              />
            </div>
            <button
              disabled={saving}
              onClick={submit}
              className="w-full rounded-lg bg-[#0F0A18] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving…" : "Extend"}
            </button>
          </div>
        </ModalShell>
      )}
    </>
  );
}

function GraceButton({
  tenantId,
  currentDays,
  onDone,
}: {
  tenantId: string;
  currentDays: number;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [days, setDays] = useState(currentDays);

  async function submit() {
    setSaving(true);
    try {
      await billingApi.updateGrace(tenantId, days);
      setOpen(false);
      onDone();
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        onClick={() => {
          setDays(currentDays);
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs font-medium text-zinc-600 hover:bg-zinc-50"
      >
        <ShieldAlert size={12} /> Grace ({currentDays}d)
      </button>
      {open && (
        <ModalShell title="Grace Period" onClose={() => setOpen(false)}>
          <div className="space-y-3">
            <p className="body-font text-xs text-zinc-500">
              Days a tenant stays active after their period ends before hard lockout.
            </p>
            <input
              type="number"
              min={0}
              max={365}
              value={days}
              onChange={(e) => setDays(Math.max(0, parseInt(e.target.value) || 0))}
              className={fieldCls}
            />
            <button
              disabled={saving}
              onClick={submit}
              className="w-full rounded-lg bg-[#0F0A18] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </ModalShell>
      )}
    </>
  );
}

function SuspendButton({
  tenantId,
  onDone,
}: {
  tenantId: string;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (reason.trim().length < 3) return;
    setSaving(true);
    try {
      await billingApi.suspend(tenantId, reason.trim());
      setOpen(false);
      onDone();
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 body-font text-xs font-medium text-rose-600 hover:bg-rose-50"
      >
        <Ban size={12} /> Suspend
      </button>
      {open && (
        <ModalShell title="Suspend Tenant" onClose={() => setOpen(false)}>
          <div className="space-y-3">
            <p className="body-font text-xs text-zinc-500">
              This immediately blocks all tenant users, regardless of their subscription dates.
            </p>
            <div>
              <label className="body-font text-[11px] text-zinc-400">Reason (required)</label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className={`${fieldCls} resize-none`}
              />
            </div>
            <button
              disabled={saving || reason.trim().length < 3}
              onClick={submit}
              className="w-full rounded-lg bg-rose-600 px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Suspending…" : "Confirm Suspension"}
            </button>
          </div>
        </ModalShell>
      )}
    </>
  );
}

function ReactivateButton({
  tenantId,
  onDone,
}: {
  tenantId: string;
  onDone: () => void;
}) {
  const [saving, setSaving] = useState(false);
  return (
    <button
      disabled={saving}
      onClick={async () => {
        if (!window.confirm("Reactivate this tenant?")) return;
        setSaving(true);
        try {
          await billingApi.reactivate(tenantId);
          onDone();
        } finally {
          setSaving(false);
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 body-font text-xs font-medium text-emerald-700 hover:bg-emerald-50"
    >
      <RotateCcw size={12} /> Reactivate
    </button>
  );
}
