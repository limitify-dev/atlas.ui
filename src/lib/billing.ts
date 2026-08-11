import { api } from "@/lib/api";

export type SubStatus = "ACTIVE" | "EXPIRING_SOON" | "EXPIRED" | "SUSPENDED";

export interface ComputedState {
  status: SubStatus;
  daysRemaining: number | null;
  isInGrace: boolean;
  isBlocked: boolean;
  blockedReason: "expired" | "suspended" | null;
}

export interface LastPayment {
  paymentDate: string;
  amount: string;
  currency: string;
}

export interface TenantSubState {
  id: string;
  name: string;
  slug: string;
  subscriptionStatus?: SubStatus | null;
  currentPeriodStart?: string | null;
  currentPeriodEnd?: string | null;
  gracePeriodDays: number;
  suspendedManually: boolean;
  suspensionReason?: string | null;
  subscriptionPlan?: string;
  computed: ComputedState;
  lastPayment: LastPayment | null;
}

export interface CurrencyAmount {
  currency: string;
  amount: number;
}

export interface BillingSummary {
  totalTenants: number;
  active: number;
  expiringSoon: number;
  expired: number;
  suspended: number;
  /** Actual collected payments, grouped by currency — never summed across currencies. */
  revenueThisMonth: CurrencyAmount[];
  revenueAllTime: CurrencyAmount[];
}

export interface PaymentRecord {
  id: string;
  tenantId: string;
  amount: string;
  currency: string;
  paymentDate: string;
  periodStart: string;
  periodEnd: string;
  paymentMethod: string;
  referenceNumber?: string | null;
  notes?: string | null;
  recordedBy?: { name: string } | null;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  tenantId: string;
  action: string;
  performedById?: string | null;
  performedBy?: { name: string } | null;
  details?: Record<string, unknown> | null;
  createdAt: string;
}

export interface SupportContact {
  email?: string | null;
  phone?: string | null;
}

const SUB_BASE = "/studio";

export const billingApi = {
  getSummary: () => api.get<BillingSummary>(`${SUB_BASE}/billing/summary`),
  getStates: (status?: string, search?: string) =>
    api.get<TenantSubState[]>(`${SUB_BASE}/subscription-states`, {
      status,
      search,
    }),
  getTenantState: (id: string) =>
    api.get<TenantSubState>(`${SUB_BASE}/tenants/${id}/subscription-state`),
  logPayment: (id: string, dto: Record<string, unknown>) =>
    api.post(`${SUB_BASE}/tenants/${id}/payments`, dto),
  listPayments: (id: string, params?: Record<string, string | number | boolean | null | undefined>) =>
    api.get<{ items: PaymentRecord[]; total: number; page: number; limit: number }>(
      `${SUB_BASE}/tenants/${id}/payments`,
      params,
    ),
  deletePayment: (id: string, paymentId: string) =>
    api.delete(`${SUB_BASE}/tenants/${id}/payments/${paymentId}`),
  extend: (id: string, dto: Record<string, unknown>) =>
    api.post(`${SUB_BASE}/tenants/${id}/subscription/extend`, dto),
  suspend: (id: string, reason: string) =>
    api.post(`${SUB_BASE}/tenants/${id}/subscription/suspend`, { reason }),
  reactivate: (id: string) =>
    api.post(`${SUB_BASE}/tenants/${id}/subscription/reactivate`),
  updateGrace: (id: string, days: number) =>
    api.patch(`${SUB_BASE}/tenants/${id}/subscription/grace-period`, { days }),
  getAuditLog: (id: string, params?: Record<string, string | number | boolean | null | undefined>) =>
    api.get<{ items: AuditEntry[]; total: number; page: number; limit: number }>(
      `${SUB_BASE}/tenants/${id}/audit-log`,
      params,
    ),
  getSupportContact: () => api.get<SupportContact>(`${SUB_BASE}/support-contact`),
  setSupportContact: (value: SupportContact) =>
    api.put(`${SUB_BASE}/settings`, { key: "support.contact", value }),
};

export const PAYMENT_METHODS = [
  "BANK_TRANSFER",
  "CASH",
  "CHEQUE",
  "MOBILE_MONEY",
  "CARD",
  "OTHER",
] as const;

export const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "UGX",
  "KES",
  "TZS",
  "NGN",
  "ZAR",
  "RWF",
  "GHS",
] as const;

export function formatCurrency(amount: number | string, currency: string) {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  try {
    return n.toLocaleString("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    });
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

/** Compact form for large totals, e.g. "RWF 2.35M" / "RWF 480.00K". Falls back to formatCurrency below 1,000. */
export function formatCompactCurrency(amount: number | string, currency: string) {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${currency} ${(n / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${currency} ${(n / 1_000).toFixed(2)}K`;
  return formatCurrency(n, currency);
}

export function formatDate(d?: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function toDateInput(d?: string | null) {
  if (!d) return "";
  return new Date(d).toISOString().split("T")[0];
}
