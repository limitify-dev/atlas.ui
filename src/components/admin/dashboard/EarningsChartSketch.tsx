import SketchCard from "@/components/admin/dashboard/SketchCard";

export default function EarningsChartSketch({
  className = "",
}: {
  className?: string;
}) {
  const monthlyAttendance = [
    { day: "01", present: 92 },
    { day: "03", present: 88 },
    { day: "06", present: 90 },
    { day: "08", present: 95 },
    { day: "11", present: 89 },
    { day: "14", present: 87 },
    { day: "17", present: 91 },
    { day: "20", present: 94 },
    { day: "23", present: 90 },
    { day: "26", present: 93 },
    { day: "28", present: 88 },
    { day: "30", present: 96 },
  ];

  const yAxisLabels = [100, 75, 50, 25, 0];

  return (
    <SketchCard
      title="Attendance Trend"
      className={`min-h-72.5 border border-[#427AB5]/20 bg-[#ffffff] shadow-[0_1px_3px_rgba(66,122,181,0.1)] ${className}`}
    >
      <div className="mb-4 flex items-center justify-between">
        <p className="body-font text-xs text-zinc-500">April 2026</p>
        <div className="body-font flex items-center gap-3 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#406AAF]" /> Present
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#F7DD7D]" /> Absent
          </span>
        </div>
      </div>

      <div className="grid h-60 grid-cols-[38px_1fr] gap-2 bg-[#FCFDFF]">
        <div className="grid h-full grid-rows-[1fr_auto]">
          <div className="flex h-full flex-col justify-between pr-1 pt-1">
            {yAxisLabels.map((label) => (
              <span
                key={label}
                className="body-font text-[10px] font-medium text-[#406AAF]/70"
              >
                {label}%
              </span>
            ))}
          </div>
          <span className="body-font text-[10px] font-medium text-transparent">
            00
          </span>
        </div>

        <div className="grid h-full grid-rows-[1fr_auto] gap-2">
          <div className="relative grid h-full grid-cols-12 items-end gap-2 border-l border-[#406AAF]/20 pl-2">
            <div className="pointer-events-none absolute inset-0 grid grid-rows-4 pl-2">
              {[0, 1, 2, 3].map((line) => (
                <div key={line} className="border-b border-[#406AAF]/10" />
              ))}
            </div>

            {monthlyAttendance.map(({ day, present }) => (
              <div
                key={day}
                className="relative z-10 flex h-full items-end justify-center gap-1"
              >
                <div
                  className="w-2.5 rounded-t bg-[#F7DD7D]"
                  style={{ height: `${100 - present}%` }}
                />
                <div
                  className="w-2.5 rounded-t bg-[#406AAF]"
                  style={{ height: `${present}%` }}
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-12 gap-2 pl-2">
            {monthlyAttendance.map(({ day }) => (
              <p
                key={day}
                className="body-font text-center text-[10px] font-medium text-[#406AAF]/75"
              >
                {day}
              </p>
            ))}
          </div>
        </div>
      </div>
    </SketchCard>
  );
}
