"use client";

import { useEffect, useState } from "react";
import {
  CreditCard,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import { api } from "@/lib/api";

interface BillingRecord {
  id: string;
  tenantId: string;
  billingCycle: string;
  amount: string;
  currency: string;
  dueDate: string;
  periodStart: string;
  periodEnd: string;
  status: string;
  notes?: string;
  paidAt?: string;
  tenant: { id: string; name: string; slug: string; status: string };
}

const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; icon: React.ElementType }
> = {
  PENDING: {
    label: "Pending",
    bg: "bg-zinc-100",
    text: "text-zinc-600",
    icon: Clock,
  },
  PAID: {
    label: "Paid",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    icon: CheckCircle2,
  },
  OVERDUE: {
    label: "Overdue",
    bg: "bg-rose-50",
    text: "text-rose-700",
    icon: AlertTriangle,
  },
  SUSPENDED: {
    label: "Suspended",
    bg: "bg-amber-50",
    text: "text-amber-700",
    icon: XCircle,
  },
};

const CYCLE_LABEL: Record<string, string> = {
  MONTHLY: "Monthly",
  TERMLY: "Termly",
  YEARLY: "Yearly",
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.PENDING;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${cfg.bg} ${cfg.text}`}
    >
      <Icon size={9} strokeWidth={2.5} />
      {cfg.label}
    </span>
  );
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const FILTERS = ["ALL", "PENDING", "PAID", "OVERDUE", "SUSPENDED"] as const;
type Filter = (typeof FILTERS)[number];

export default function StudioBillingPage() {
  const [records, setRecords] = useState<BillingRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [showCreate, setShowCreate] = useState(false);

  // Create form state
  const [form, setForm] = useState({
    tenantId: "",
    billingCycle: "MONTHLY",
    amount: "",
    currency: "USD",
    dueDate: "",
    periodStart: "",
    periodEnd: "",
    notes: "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const load = () => {
    setIsLoading(true);
    api
      .get<BillingRecord[]>("/studio/billing")
      .then((r) => setRecords(Array.isArray(r.data) ? r.data : []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered =
    filter === "ALL" ? records : records.filter((r) => r.status === filter);

  const counts = FILTERS.reduce(
    (acc, f) => {
      acc[f] =
        f === "ALL"
          ? records.length
          : records.filter((r) => r.status === f).length;
      return acc;
    },
    {} as Record<Filter, number>,
  );

  async function handleMarkPaid(id: string) {
    await api.patch(`/studio/billing/${id}`, { status: "PAID" });
    load();
  }

  async function handleCreate() {
    if (
      !form.tenantId ||
      !form.amount ||
      !form.dueDate ||
      !form.periodStart ||
      !form.periodEnd
    ) {
      setSaveError("All required fields must be filled.");
      return;
    }
    setIsSaving(true);
    setSaveError("");
    try {
      await api.post(`/studio/tenants/${form.tenantId}/billing`, {
        billingCycle: form.billingCycle,
        amount: parseFloat(form.amount),
        currency: form.currency,
        dueDate: form.dueDate,
        periodStart: form.periodStart,
        periodEnd: form.periodEnd,
        notes: form.notes || undefined,
      });
      setShowCreate(false);
      setForm({
        tenantId: "",
        billingCycle: "MONTHLY",
        amount: "",
        currency: "USD",
        dueDate: "",
        periodStart: "",
        periodEnd: "",
        notes: "",
      });
      load();
    } catch {
      setSaveError("Failed to create billing record.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="max-w-5xl space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="atlas-font text-xl font-black text-[#1A1020] tracking-tight">
            Billing & Subscriptions
          </h1>
          <p className="body-font text-sm text-zinc-400 mt-0.5">
            Manage billing periods and payment status per tenant.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F0A18] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-90 transition-opacity"
        >
          <Plus size={12} /> New Record
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div className="bg-white border border-zinc-100 rounded-xl p-5">
          <p className="body-font text-xs font-semibold text-zinc-500 mb-3 uppercase tracking-wider">
            New Billing Record
          </p>
          {saveError && (
            <p className="body-font text-xs text-rose-600 mb-3">{saveError}</p>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className="body-font text-xs text-zinc-400">
                Tenant ID
              </label>
              <input
                value={form.tenantId}
                onChange={(e) => setForm({ ...form, tenantId: e.target.value })}
                placeholder="uuid"
                className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
              />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-400">Cycle</label>
              <select
                value={form.billingCycle}
                onChange={(e) =>
                  setForm({ ...form, billingCycle: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
              >
                <option value="MONTHLY">Monthly</option>
                <option value="TERMLY">Termly</option>
                <option value="YEARLY">Yearly</option>
              </select>
            </div>
            <div>
              <label className="body-font text-xs text-zinc-400">Amount</label>
              <input
                type="number"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="299.00"
                className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
              />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-400">
                Due Date
              </label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
              />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-400">
                Period Start
              </label>
              <input
                type="date"
                value={form.periodStart}
                onChange={(e) =>
                  setForm({ ...form, periodStart: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
              />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-400">
                Period End
              </label>
              <input
                type="date"
                value={form.periodEnd}
                onChange={(e) =>
                  setForm({ ...form, periodEnd: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
              />
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              disabled={isSaving}
              onClick={handleCreate}
              className="rounded-lg bg-[#0F0A18] px-3 py-1.5 body-font text-xs font-semibold text-white disabled:opacity-60"
            >
              {isSaving ? "Saving…" : "Create"}
            </button>
            <button
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs text-zinc-500 hover:bg-zinc-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Filter pills */}
      <div className="flex gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-full body-font text-xs font-medium transition-all ${
              filter === f
                ? "bg-[#0F0A18] text-white"
                : "bg-white border border-zinc-200 text-zinc-500 hover:bg-zinc-50"
            }`}
          >
            {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
            <span className="ml-1 opacity-50">{counts[f]}</span>
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-zinc-100 rounded-xl overflow-hidden">
        {isLoading ? (
          <p className="py-10 text-center body-font text-sm text-zinc-400">
            Loading…
          </p>
        ) : filtered.length === 0 ? (
          <div className="py-14 text-center">
            <CreditCard size={28} className="mx-auto text-zinc-200 mb-3" />
            <p className="body-font text-sm text-zinc-400">
              No billing records found.
            </p>
          </div>
        ) : (
          <table className="w-full body-font text-sm text-left">
            <thead>
              <tr className="border-b border-zinc-100">
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Tenant
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Cycle
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Amount
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Period
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Due
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Status
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-zinc-50 hover:bg-zinc-50/50 transition-colors"
                >
                  <td className="px-4 py-3">
                    <p className="text-xs font-semibold text-[#1A1020]">
                      {r.tenant?.name ?? "—"}
                    </p>
                    <p className="text-[10px] text-zinc-400 font-mono mt-0.5">
                      {r.tenant?.slug}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {CYCLE_LABEL[r.billingCycle] ?? r.billingCycle}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-[#1A1020]">
                    {parseFloat(r.amount).toLocaleString("en-US", {
                      style: "currency",
                      currency: r.currency,
                    })}
                  </td>
                  <td className="px-4 py-3 text-[11px] text-zinc-400">
                    {fmt(r.periodStart)} → {fmt(r.periodEnd)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-[11px] font-medium ${new Date(r.dueDate) < new Date() && r.status === "PENDING" ? "text-rose-600" : "text-zinc-500"}`}
                    >
                      {fmt(r.dueDate)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3">
                    {r.status === "PENDING" || r.status === "OVERDUE" ? (
                      <button
                        onClick={() => handleMarkPaid(r.id)}
                        className="body-font text-[11px] font-medium text-emerald-600 hover:underline"
                      >
                        Mark paid
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
