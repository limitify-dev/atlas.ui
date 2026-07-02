"use client";

import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Wallet,
  DollarSign,
  Users,
} from "lucide-react";
import Link from "next/link";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import { useFinanceStats } from "@/hooks/useFinanceStats";
import { cn } from "@/lib/utils";

const fmtCurrency = (n: number, currency = "RWF") => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M ${currency}`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k ${currency}`;
  return `${n.toLocaleString()} ${currency}`;
};

export default function FinanceOverviewPage() {
  const { invoices, summary, isLoading } = useFinanceStats();

  // Calculate stats from invoices (fallback when summary is null)
  const outstandingTotal = summary?.outstandingTotal ?? invoices?.items?.reduce((sum, inv) => sum + (inv.amountOutstanding || 0), 0) ?? 0;
  const overdueCount = summary?.overdueAccounts ?? invoices?.items?.filter(inv => inv.status === 'OVERDUE').length ?? 0;
  const promiseToPay = summary?.promiseToPay ?? 0;
  const reminderDelivery = summary?.reminderDeliveryRate ?? 0;
  const totalInvoices = summary?.totalInvoices ?? invoices?.total ?? 0;
  const paidAmount = summary?.paidAmount ?? 0;
  const pendingAmount = summary?.pendingAmount ?? 0;

  const metrics = [
    {
      label: "Outstanding Total",
      value: isLoading ? "—" : fmtCurrency(outstandingTotal),
      note: "Unpaid across all fee items",
      icon: Wallet,
      iconBg: "#406AAF",
      iconFg: "#FFFFFF",
    },
    {
      label: "Overdue Accounts",
      value: isLoading ? "—" : overdueCount,
      note: "Need immediate follow-up",
      icon: AlertTriangle,
      iconBg: "#FFE8BE",
      iconFg: "#8A4B00",
    },
    {
      label: "Promise to Pay",
      value: isLoading ? "—" : promiseToPay,
      note: "Pending payment verification",
      icon: Clock3,
      iconBg: "#F7DD7D",
      iconFg: "#1A1020",
    },
    {
      label: "Reminder Delivery",
      value: isLoading ? "—" : `${reminderDelivery}%`,
      note: "SMS + Email delivery rate",
      icon: CheckCircle2,
      iconBg: "#D8F3E6",
      iconFg: "#166534",
    },
  ];

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Finance"
        subtitle="Overview of school fee collection, balances, and reminder performance."
        breadcrumbs={["Finance", "Overview"]}
      />

      {/* KPI cards */}
      <section className="overflow-hidden rounded-3xl bg-linear-to-b from-white to-[#F7FAFF]">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((item, idx) => (
            <div key={item.label} className={cn("p-4 sm:p-5", idx < 2 ? "sm:border-b sm:border-zinc-200/80 xl:border-b-0" : "", idx < 3 ? "xl:border-r xl:border-zinc-200/80" : "")}>
              <p className="body-font text-sm text-zinc-500">{item.label}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div>
                  <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">{item.value}</p>
                  <p className="body-font mt-1 text-xs text-zinc-400">{item.note}</p>
                </div>
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: item.iconBg, color: item.iconFg }}>
                  <item.icon size={18} strokeWidth={2.1} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Invoice summary bar */}
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center gap-2 text-zinc-500">
            <DollarSign size={15} />
            <span className="body-font text-xs uppercase tracking-wide">Total Collected</span>
          </div>
          <p className="atlas-font mt-1 text-xl font-black text-[#1A1020]">
            {isLoading ? "—" : fmtCurrency(paidAmount)}
          </p>
          <p className="body-font text-xs text-zinc-400 mt-0.5">
            {isLoading ? "" : `${invoices?.items?.filter(i => i.status === 'PAID').length ?? 0} paid invoices`}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center gap-2 text-zinc-500">
            <Clock3 size={15} />
            <span className="body-font text-xs uppercase tracking-wide">Pending</span>
          </div>
          <p className="atlas-font mt-1 text-xl font-black text-[#1A1020]">
            {isLoading ? "—" : fmtCurrency(pendingAmount)}
          </p>
          <p className="body-font text-xs text-zinc-400 mt-0.5">
            {isLoading ? "" : `${totalInvoices} total invoice${totalInvoices !== 1 ? 's' : ''}`}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="flex items-center gap-2 text-zinc-500">
            <Users size={15} />
            <span className="body-font text-xs uppercase tracking-wide">Accounts with Balance</span>
          </div>
          <p className="atlas-font mt-1 text-xl font-black text-[#1A1020]">
            {isLoading ? "—" : overdueCount + (invoices?.items?.filter(i => i.status === 'PARTIALLY_PAID').length ?? 0)}
          </p>
          <p className="body-font text-xs text-zinc-400 mt-0.5">
            {isLoading ? "" : `${overdueCount} overdue · ${invoices?.items?.filter(i => i.status === 'PARTIALLY_PAID').length ?? 0} partial`}
          </p>
        </div>
      </section>

      {/* Quick links */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: Wallet,         label: "Outstanding Payments", desc: "View and manage unpaid balances, import Excel, approve submissions.", href: "/finance/outstanding", bg: "#EEF4FB", fg: "text-[#427AB5]" },
          { icon: BellRing,       label: "Fee Reminders",        desc: "Manage fee items and send SMS or email reminders to parents.", href: "/finance/reminders",   bg: "#EEFAF3", fg: "text-emerald-700" },
          { icon: ClipboardCheck, label: "Follow-up Queue",      desc: "Track payment promises and verify fulfilment.",               href: "/finance/follow-up",   bg: "#FFF8EC", fg: "text-amber-700" },
        ].map(({ icon: Icon, label, desc, href, bg, fg }) => (
          <Link key={href} href={href} className="rounded-xl border border-zinc-200 bg-white p-4 hover:bg-zinc-50 transition-colors block">
            <div className="inline-flex w-8 h-8 items-center justify-center rounded-lg mb-3" style={{ backgroundColor: bg }}>
              <Icon size={16} className={fg} />
            </div>
            <p className="body-font text-sm font-semibold text-[#1A1020]">{label}</p>
            <p className="body-font text-xs text-zinc-400 mt-0.5">{desc}</p>
          </Link>
        ))}
      </div>

      {/* Loading/error state */}
      {isLoading && (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-center">
          <p className="body-font text-xs text-zinc-400">Loading finance data...</p>
        </div>
      )}
    </div>
  );
}