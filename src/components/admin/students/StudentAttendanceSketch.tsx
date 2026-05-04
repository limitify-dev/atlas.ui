import SketchCard from "@/components/admin/common/SketchCard";

const legend = [
  ["Present", "#406AAF"],
  ["Late Coming", "#F7DD7D"],
  ["Absent", "#FFE8BE"],
] as const;

export default function StudentAttendanceSketch() {
  return (
    <SketchCard
      title="Attendance"
      className="bg-white border border-zinc-200/70 min-h-82.5"
    >
      <div className="mb-4 h-5 w-20 rounded bg-zinc-100" />

      <div className="grid gap-4 md:grid-cols-[180px_minmax(0,1fr)] md:items-center">
        <div className="mx-auto h-45 w-45 rounded-full border-28 border-[#406AAF] border-r-[#F7DD7D] border-b-[#F7DD7D] border-l-[#FFE8BE]" />

        <div className="space-y-2">
          {legend.map(([name, color]) => (
            <div
              key={name}
              className="flex items-center gap-2 body-font text-sm text-zinc-600"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span>{name}</span>
            </div>
          ))}
        </div>
      </div>
    </SketchCard>
  );
}
