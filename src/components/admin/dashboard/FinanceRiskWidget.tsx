import { ArrowUpRight, CircleDollarSign } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";

const feeBuckets = [
  { label: "Outstanding", value: "$42,610", tone: "text-rose-600", bg: "bg-rose-50" },
  { label: "Due This Week", value: "$18,340", tone: "text-amber-700", bg: "bg-amber-50" },
  { label: "Collected (MTD)", value: "$96,880", tone: "text-emerald-700", bg: "bg-emerald-50" },
];

const topRiskAccounts = [
  { group: "Grade 11 Pink", overdue: "$4,120", accounts: 7 },
  { group: "Grade 10 Blue", overdue: "$3,380", accounts: 6 },
  { group: "Transport Fee", overdue: "$2,050", accounts: 11 },
];

export default function FinanceRiskWidget() {
  return (
    <SketchCard
      title="Finance Risk Snapshot"
      className="border border-[#427AB5]/20 bg-white shadow-[0_1px_3px_rgba(66,122,181,0.12)]"
    >
      <div className="grid gap-2.5 sm:grid-cols-3">
        {feeBuckets.map((item) => (
          <div key={item.label} className={`rounded-xl border border-zinc-200/70 p-3 ${item.bg}`}>
            <p className="body-font text-xs text-zinc-500">{item.label}</p>
            <p className={`atlas-font mt-1.5 text-2xl font-black tracking-tight ${item.tone}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-xl border border-zinc-200/80 bg-[#FCFDFF] p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <p className="body-font text-xs font-semibold text-zinc-600">Highest-Risk Buckets</p>
          <span className="inline-flex items-center gap-1 body-font text-[11px] text-zinc-500">
            <CircleDollarSign size={12} /> Collection rate: 78%
          </span>
        </div>

        <div className="space-y-2">
          {topRiskAccounts.map((item) => (
            <div
              key={item.group}
              className="flex items-center justify-between rounded-lg border border-zinc-200/70 bg-white px-3 py-2"
            >
              <div>
                <p className="body-font text-xs font-semibold text-[#1A1020]">{item.group}</p>
                <p className="body-font text-[11px] text-zinc-400">{item.accounts} overdue accounts</p>
              </div>
              <div className="text-right">
                <p className="atlas-font text-sm font-black text-rose-600">{item.overdue}</p>
                <button className="inline-flex items-center gap-1 body-font text-[11px] text-[#406AAF] hover:text-[#1A1020]">
                  Review
                  <ArrowUpRight size={11} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SketchCard>
  );
}
