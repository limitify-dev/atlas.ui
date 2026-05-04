import SketchCard from "@/components/admin/common/SketchCard";

const stats = [
  { label: "Attendance Rate", value: "92%", active: true },
  { label: "Assignments Done", value: "18", active: false },
  { label: "Exam Average", value: "B+", active: false },
  { label: "Outstanding Fees", value: "$512", active: true },
];

export default function StudentTopStatsSketch() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((card) => (
        <SketchCard key={card.label} className="bg-white border border-zinc-200/70">
          <p className="body-font text-sm text-zinc-500">{card.label}</p>
          <div className="mt-2 flex items-center justify-between">
            <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
              {card.value}
            </p>
            <div
              className={`h-9 w-9 rounded-full ${card.active ? "bg-[#406AAF]" : "bg-zinc-100"}`}
            />
          </div>
        </SketchCard>
      ))}
    </div>
  );
}
