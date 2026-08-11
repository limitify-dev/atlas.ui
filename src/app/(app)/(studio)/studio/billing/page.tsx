"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CreditCard,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Ban,
  DollarSign,
  ChevronRight,
  Search,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  billingApi,
  formatCurrency,
  formatCompactCurrency,
  formatDate,
  CURRENCIES,
  type BillingSummary,
  type TenantSubState,
} from "@/lib/billing";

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
  source: "MANUAL" | "AUTO";
  notes?: string;
  paidAt?: string;
  tenant: { id: string; name: string; slug: string; status: string };
}

const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; icon: React.ElementType }
> = {
  PENDING: { label: "Pending", bg: "bg-zinc-100", text: "text-zinc-600", icon: Clock },
  PAID: { label: "Paid", bg: "bg-emerald-50", text: "text-emerald-700", icon: CheckCircle2 },
  OVERDUE: { label: "Overdue", bg: "bg-rose-50", text: "text-rose-700", icon: AlertTriangle },
  SUSPENDED: { label: "Suspended", bg: "bg-amber-50", text: "text-amber-700", icon: XCircle },
};

const SUB_STATUS_CONFIG: Record<string, { label: string; bg: string; text: string; icon: React.ElementType }> = {
  ACTIVE: { label: "Active", bg: "bg-emerald-50", text: "text-emerald-700", icon: CheckCircle2 },
  EXPIRING_SOON: { label: "Expiring Soon", bg: "bg-amber-50", text: "text-amber-700", icon: Clock },
  EXPIRED: { label: "Expired", bg: "bg-rose-50", text: "text-rose-700", icon: AlertTriangle },
  SUSPENDED: { label: "Suspended", bg: "bg-zinc-100", text: "text-zinc-600", icon: Ban },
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
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${cfg.bg} ${cfg.text}`}>
      <Icon size={9} strokeWidth={2.5} />
      {cfg.label}
    </span>
  );
}

function SubStatusBadge({ status }: { status: string }) {
  const cfg = SUB_STATUS_CONFIG[status] ?? SUB_STATUS_CONFIG.ACTIVE;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${cfg.bg} ${cfg.text}`}>
      <Icon size={9} strokeWidth={2.5} />
      {cfg.label.replace("_", " ")}
    </span>
  );
}

function SourceBadge({ source }: { source: "MANUAL" | "AUTO" }) {
  const isAuto = source === "AUTO";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
        isAuto ? "bg-sky-50 text-sky-700" : "bg-zinc-100 text-zinc-500"
      }`}
    >
      {isAuto ? "Auto" : "Manual"}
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

interface TenantOption { id: string; name: string; slug: string }

export default function StudioBillingPage() {
  // Real subscription/payment overview
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [states, setStates] = useState<TenantSubState[]>([]);
  const [statesLoading, setStatesLoading] = useState(true);
  const [statesError, setStatesError] = useState(false);
  const [search, setSearch] = useState("");

  // Full, unfiltered tenant list for the "New Billing Record" picker —
  // deliberately separate from `states`, which is scoped by the search box above.
  const [allTenants, setAllTenants] = useState<TenantOption[]>([]);

  // Manual billing records (ad-hoc / off-cycle charges)
  const [records, setRecords] = useState<BillingRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    tenantId: "",
    billingCycle: "MONTHLY",
    amount: "",
    currency: "RWF",
    dueDate: "",
    periodStart: "",
    periodEnd: "",
    notes: "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const loadOverview = () => {
    setStatesLoading(true);
    setStatesError(false);
    Promise.all([billingApi.getSummary(), billingApi.getStates(undefined, search || undefined)])
      .then(([s, st]) => {
        setSummary(s.data);
        setStates(Array.isArray(st.data) ? st.data : []);
      })
      .catch(() => setStatesError(true))
      .finally(() => setStatesLoading(false));
  };

  const load = () => {
    setIsLoading(true);
    setLoadError(false);
    api
      .get<BillingRecord[]>("/studio/billing")
      .then((r) => setRecords(Array.isArray(r.data) ? r.data : []))
      .catch(() => setLoadError(true))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
    api
      .get<TenantOption[]>("/studio/tenants")
      .then((r) => setAllTenants(Array.isArray(r.data) ? r.data : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(loadOverview, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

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

  function resetForm() {
    setForm({ tenantId: "", billingCycle: "MONTHLY", amount: "", currency: "RWF", dueDate: "", periodStart: "", periodEnd: "", notes: "" });
    setEditingId(null);
    setShowCreate(false);
    setSaveError("");
  }

  function startEdit(r: BillingRecord) {
    setForm({
      tenantId: r.tenantId,
      billingCycle: r.billingCycle,
      amount: r.amount,
      currency: r.currency,
      dueDate: r.dueDate.slice(0, 10),
      periodStart: r.periodStart.slice(0, 10),
      periodEnd: r.periodEnd.slice(0, 10),
      notes: r.notes ?? "",
    });
    setEditingId(r.id);
    setSaveError("");
    setShowCreate(true);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this billing record? This cannot be undone.")) return;
    await api.delete(`/studio/billing/${id}`);
    load();
  }

  async function handleCreate() {
    if (!form.tenantId || !form.amount || !form.dueDate || !form.periodStart || !form.periodEnd) {
      setSaveError("All required fields must be filled.");
      return;
    }
    setIsSaving(true);
    setSaveError("");
    try {
      if (editingId) {
        await api.patch(`/studio/billing/${editingId}`, {
          billingCycle: form.billingCycle,
          amount: parseFloat(form.amount),
          currency: form.currency,
          dueDate: form.dueDate,
          periodStart: form.periodStart,
          periodEnd: form.periodEnd,
          notes: form.notes || undefined,
        });
      } else {
        await api.post(`/studio/tenants/${form.tenantId}/billing`, {
          billingCycle: form.billingCycle,
          amount: parseFloat(form.amount),
          currency: form.currency,
          dueDate: form.dueDate,
          periodStart: form.periodStart,
          periodEnd: form.periodEnd,
          notes: form.notes || undefined,
        });
      }
      resetForm();
      load();
    } catch {
      setSaveError(editingId ? "Failed to update billing record." : "Failed to create billing record.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="atlas-font text-xl font-black text-[#1A1020] tracking-tight">
          Billing & Subscriptions
        </h1>
        <p className="body-font text-sm text-zinc-400 mt-0.5">
          Subscription revenue, payment history, and per-tenant billing.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { label: "Tenants", value: summary?.totalTenants ?? "—", icon: CreditCard, accent: "#7BA7D4" },
          { label: "Active", value: summary?.active ?? "—", icon: CheckCircle2, accent: "#6EBF8B" },
          { label: "Expiring Soon", value: summary?.expiringSoon ?? "—", icon: Clock, accent: "#E4A95C" },
          { label: "Expired", value: summary?.expired ?? "—", icon: AlertTriangle, accent: "#E07B7B" },
          { label: "Suspended", value: summary?.suspended ?? "—", icon: Ban, accent: "#A78FD4" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="bg-white rounded-xl border border-zinc-100 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="body-font text-[11px] text-zinc-400 font-medium">{s.label}</span>
                <span
                  className="inline-flex h-6 w-6 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `${s.accent}18`, color: s.accent }}
                >
                  <Icon size={12} strokeWidth={2} />
                </span>
              </div>
              <p className="atlas-font text-lg font-black text-[#1A1020] leading-none">{s.value}</p>
            </div>
          );
        })}

        {/* Revenue (mo) — per-currency, since payments are never summed across currencies */}
        <div className="bg-white rounded-xl border border-zinc-100 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="body-font text-[11px] text-zinc-400 font-medium">Revenue (mo)</span>
            <span
              className="inline-flex h-6 w-6 items-center justify-center rounded-lg"
              style={{ backgroundColor: "#5DA89118", color: "#5DA891" }}
            >
              <DollarSign size={12} strokeWidth={2} />
            </span>
          </div>
          {!summary || summary.revenueThisMonth.length === 0 ? (
            <p className="atlas-font text-lg font-black text-[#1A1020] leading-none">—</p>
          ) : (
            <div className="space-y-0.5">
              {summary.revenueThisMonth.map((r) => (
                <p key={r.currency} className="atlas-font text-lg font-black text-[#1A1020] leading-none">
                  {formatCompactCurrency(r.amount, r.currency)}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tenant subscriptions & payments */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="atlas-font text-sm font-black text-[#1A1020] tracking-tight">
            Tenant Subscriptions & Payments
          </h2>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tenants…"
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 body-font text-xs outline-none focus:border-zinc-400 w-48"
          />
        </div>
        <div className="bg-white border border-zinc-100 rounded-xl overflow-hidden">
          {statesLoading ? (
            <p className="py-10 text-center body-font text-sm text-zinc-400">Loading…</p>
          ) : statesError ? (
            <div className="py-14 text-center">
              <AlertTriangle size={28} className="mx-auto text-rose-200 mb-3" />
              <p className="body-font text-sm text-rose-500">Couldn't load subscription data. Try refreshing.</p>
            </div>
          ) : states.length === 0 ? (
            <div className="py-14 text-center">
              <CreditCard size={28} className="mx-auto text-zinc-200 mb-3" />
              <p className="body-font text-sm text-zinc-400">No tenants found.</p>
            </div>
          ) : (
            <table className="w-full body-font text-sm text-left">
              <thead>
                <tr className="border-b border-zinc-100">
                  <th className="px-4 py-3 text-xs font-medium text-zinc-400">Tenant</th>
                  <th className="px-4 py-3 text-xs font-medium text-zinc-400">Plan</th>
                  <th className="px-4 py-3 text-xs font-medium text-zinc-400">Status</th>
                  <th className="px-4 py-3 text-xs font-medium text-zinc-400">Period Ends</th>
                  <th className="px-4 py-3 text-xs font-medium text-zinc-400">Last Payment</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {states.map((s) => (
                  <tr key={s.id} className="border-t border-zinc-50 hover:bg-zinc-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-[#1A1020]">{s.name}</p>
                      <p className="text-[10px] text-zinc-400 font-mono mt-0.5">{s.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">{s.subscriptionPlan ?? "—"}</td>
                    <td className="px-4 py-3">
                      <SubStatusBadge status={s.computed.status} />
                    </td>
                    <td className="px-4 py-3 text-[11px] text-zinc-400">{formatDate(s.currentPeriodEnd)}</td>
                    <td className="px-4 py-3 text-[11px] text-zinc-500">
                      {s.lastPayment
                        ? `${formatCurrency(s.lastPayment.amount, s.lastPayment.currency)} · ${formatDate(s.lastPayment.paymentDate)}`
                        : "No payments logged"}
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={`/studio/tenants/${s.id}`}
                        className="inline-flex items-center gap-0.5 body-font text-[11px] font-medium text-zinc-400 hover:text-[#1A1020] transition-colors"
                      >
                        Manage <ChevronRight size={11} />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Manual billing records (ad-hoc / off-cycle) */}
      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="atlas-font text-sm font-black text-[#1A1020] tracking-tight">
              Billing Records
            </h2>
            <p className="body-font text-xs text-zinc-400 mt-0.5">
              Ad-hoc, off-cycle, and auto-generated charges tracked separately from subscription payments.
            </p>
          </div>
          <button
            onClick={() => {
              resetForm();
              setShowCreate(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F0A18] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-90 transition-opacity"
          >
            <Plus size={12} /> New Record
          </button>
        </div>

        {showCreate && (
          <div className="bg-white border border-zinc-100 rounded-xl p-5">
            <p className="body-font text-xs font-semibold text-zinc-500 mb-3 uppercase tracking-wider">
              {editingId ? "Edit Billing Record" : "New Billing Record"}
            </p>
            {saveError && <p className="body-font text-xs text-rose-600 mb-3">{saveError}</p>}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="body-font text-xs text-zinc-400">Tenant</label>
                {editingId ? (
                  <div className="mt-1 rounded-lg border border-zinc-100 bg-zinc-50 px-2.5 py-1.5 body-font text-xs text-zinc-500">
                    {allTenants.find((t) => t.id === form.tenantId)?.name ?? "—"}
                  </div>
                ) : (
                  <div className="mt-1">
                    <TenantSearchCombobox
                      items={allTenants}
                      value={form.tenantId}
                      onSelect={(id) => setForm({ ...form, tenantId: id })}
                    />
                  </div>
                )}
              </div>
              <div>
                <label className="body-font text-xs text-zinc-400">Cycle</label>
                <select
                  value={form.billingCycle}
                  onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}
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
                  placeholder="50000"
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
                />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-400">Currency</label>
                <select
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="body-font text-xs text-zinc-400">Due Date</label>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
                />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-400">Period Start</label>
                <input
                  type="date"
                  value={form.periodStart}
                  onChange={(e) => setForm({ ...form, periodStart: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
                />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-400">Period End</label>
                <input
                  type="date"
                  value={form.periodEnd}
                  onChange={(e) => setForm({ ...form, periodEnd: e.target.value })}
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
                {isSaving ? "Saving…" : editingId ? "Save Changes" : "Create"}
              </button>
              <button
                onClick={resetForm}
                className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs text-zinc-500 hover:bg-zinc-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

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

        <div className="bg-white border border-zinc-100 rounded-xl overflow-hidden">
          {isLoading ? (
            <p className="py-10 text-center body-font text-sm text-zinc-400">Loading…</p>
          ) : loadError ? (
            <div className="py-14 text-center">
              <AlertTriangle size={28} className="mx-auto text-rose-200 mb-3" />
              <p className="body-font text-sm text-rose-500">Couldn't load billing records. Try refreshing.</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-14 text-center">
              <CreditCard size={28} className="mx-auto text-zinc-200 mb-3" />
              <p className="body-font text-sm text-zinc-400">No manual billing records found.</p>
            </div>
          ) : (
            <table className="w-full body-font text-sm text-left">
              <thead>
                <tr className="border-b border-zinc-100">
                  <th className="px-4 py-3 text-xs font-medium text-zinc-400">Tenant</th>
                  <th className="px-4 py-3 text-xs font-medium text-zinc-400">Cycle</th>
                  <th className="px-4 py-3 text-xs font-medium text-zinc-400">Amount</th>
                  <th className="px-4 py-3 text-xs font-medium text-zinc-400">Period</th>
                  <th className="px-4 py-3 text-xs font-medium text-zinc-400">Due</th>
                  <th className="px-4 py-3 text-xs font-medium text-zinc-400">Status</th>
                  <th className="px-4 py-3 text-xs font-medium text-zinc-400">Source</th>
                  <th className="px-4 py-3 text-xs font-medium text-zinc-400"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-t border-zinc-50 hover:bg-zinc-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-[#1A1020]">{r.tenant?.name ?? "—"}</p>
                      <p className="text-[10px] text-zinc-400 font-mono mt-0.5">{r.tenant?.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">{CYCLE_LABEL[r.billingCycle] ?? r.billingCycle}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#1A1020]">
                      {parseFloat(r.amount).toLocaleString("en-US", { style: "currency", currency: r.currency })}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-zinc-400">
                      {fmt(r.periodStart)} → {fmt(r.periodEnd)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-[11px] font-medium ${new Date(r.dueDate) < new Date() && r.status === "PENDING" ? "text-rose-600" : "text-zinc-500"}`}>
                        {fmt(r.dueDate)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3">
                      <SourceBadge source={r.source} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2.5">
                        {(r.status === "PENDING" || r.status === "OVERDUE") && (
                          <button
                            onClick={() => handleMarkPaid(r.id)}
                            className="body-font text-[11px] font-medium text-emerald-600 hover:underline"
                          >
                            Mark paid
                          </button>
                        )}
                        <button
                          onClick={() => startEdit(r)}
                          className="body-font text-[11px] font-medium text-zinc-500 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(r.id)}
                          className="body-font text-[11px] font-medium text-rose-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function TenantSearchCombobox({
  items,
  value,
  onSelect,
}: {
  items: TenantOption[];
  value: string;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const selected = items.find((i) => i.id === value);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = q ? items.filter((i) => i.name.toLowerCase().includes(q)) : items;
    return pool.slice(0, 8);
  }, [items, query]);

  return (
    <div className="relative">
      <div className="relative">
        <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
        <input
          type="text"
          value={open ? query : (selected ? selected.name : "")}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            if (value) onSelect("");
          }}
          onFocus={() => {
            setQuery("");
            setOpen(true);
          }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Search tenant by name…"
          className="w-full rounded-lg border border-zinc-200 bg-white pl-7 pr-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
        />
      </div>
      {open && (
        <div className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-zinc-200 bg-white shadow-lg">
          {results.length === 0 ? (
            <p className="px-3 py-2 body-font text-xs text-zinc-400">No matches</p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelect(item.id);
                  setQuery("");
                  setOpen(false);
                }}
                className="flex w-full flex-col items-start px-3 py-2 text-left hover:bg-zinc-50 transition-colors"
              >
                <span className="body-font text-xs font-medium text-[#1A1020]">{item.name}</span>
                <span className="body-font text-[10px] text-zinc-400 font-mono">{item.slug}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
