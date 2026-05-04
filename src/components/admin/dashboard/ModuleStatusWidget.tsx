import { ArrowUpRight } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";

type ModuleState = {
  module: "Academics" | "Library" | "Logistics";
  status: "Needs attention" | "Stable" | "In progress";
  kpiA: string;
  kpiB: string;
  tone: string;
};

const moduleStates: ModuleState[] = [
  {
    module: "Academics",
    status: "Needs attention",
    kpiA: "6 pending approvals",
    kpiB: "9 competency risks",
    tone: "text-amber-700 bg-amber-100",
  },
  {
    module: "Library",
    status: "In progress",
    kpiA: "11 overdue books",
    kpiB: "2 inventory reconciliations",
    tone: "text-sky-700 bg-sky-100",
  },
  {
    module: "Logistics",
    status: "Stable",
    kpiA: "3 facility tickets open",
    kpiB: "97% transport uptime",
    tone: "text-emerald-700 bg-emerald-100",
  },
];

export default function ModuleStatusWidget() {
  return (
    <SketchCard className="rounded-2xl bg-[#F8FAFD] p-4 shadow-none">
      <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">Module Status</h3>
      <p className="body-font mt-1 text-xs text-zinc-500">
        Live summary across high-impact modules.
      </p>

      <div className="mt-4 divide-y divide-zinc-200/80 rounded-xl bg-white/85 px-3">
        {moduleStates.map((item) => (
          <article key={item.module} className="py-3">
            <div className="flex items-center justify-between gap-2">
              <p className="atlas-font text-sm font-black text-[#1A1020]">{item.module}</p>
              <span className={`rounded-full px-2 py-1 body-font text-[11px] font-semibold ${item.tone}`}>
                {item.status}
              </span>
            </div>
            <p className="body-font mt-2 text-xs text-zinc-500">{item.kpiA}</p>
            <p className="body-font text-xs text-zinc-500">{item.kpiB}</p>
            <button className="mt-2 inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020]">
              Open module
              <ArrowUpRight size={12} />
            </button>
          </article>
        ))}
      </div>
    </SketchCard>
  );
}
