import SketchCard from "@/components/admin/common/SketchCard";
import SketchTableCard from "@/components/admin/common/SketchTableCard";
import SketchPill from "@/components/admin/common/SketchPill";

const feeRows = [
  ["Tuition - Term 2", "$420", "15 Mar 2026", <SketchPill tone="warn">Due</SketchPill>],
  ["Transport", "$80", "15 Mar 2026", <SketchPill tone="warn">Due</SketchPill>],
  ["Library Fine", "$12", "28 Feb 2026", <SketchPill tone="bad">Overdue</SketchPill>],
  ["Lab Fee", "$55", "02 Feb 2026", <SketchPill tone="good">Paid</SketchPill>],
] as const;

export default function StudentFinancialsSketch() {
  return (
    <div className="space-y-4">
      <SketchCard title="Financials" className="bg-white border border-zinc-200/70">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-zinc-50 p-3">
            <p className="body-font text-xs text-zinc-500">Outstanding</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">$512</p>
          </div>
          <div className="rounded-xl bg-zinc-50 p-3">
            <p className="body-font text-xs text-zinc-500">Paid This Term</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">$1,040</p>
          </div>
          <div className="rounded-xl bg-zinc-50 p-3">
            <p className="body-font text-xs text-zinc-500">Next Due</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">15 Mar</p>
          </div>
        </div>
      </SketchCard>

      <SketchTableCard
        title="Fee Items"
        columns={["Item", "Amount", "Due Date", "Status"]}
        rows={feeRows.map((row) => [...row])}
        minWidth="640px"
      />
    </div>
  );
}
