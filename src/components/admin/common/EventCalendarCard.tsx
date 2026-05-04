"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";

interface EventCalendarCardProps {
  secondTabLabel?: string;
}

const highlights = [
  { day: 3, color: "bg-[#F7DD7D]" },
  { day: 10, color: "bg-[#F7DD7D]" },
  { day: 14, color: "bg-[#F7DD7D]" },
  { day: 22, color: "bg-[#F7DD7D]" },
];

export default function EventCalendarCard({
  secondTabLabel = "Events",
}: EventCalendarCardProps) {
  const today = new Date();
  const [viewDate, setViewDate] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );

  const month = viewDate.getMonth();
  const year = viewDate.getFullYear();

  const monthOptions = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const yearOptions = Array.from(
    { length: 9 },
    (_, i) => today.getFullYear() - 4 + i,
  );

  const { monthLabel, cells } = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const mondayBasedOffset = (firstDay.getDay() + 6) % 7;

    const label = firstDay.toLocaleString("en-US", {
      month: "short",
      year: "numeric",
    });

    const leading = Array.from({ length: mondayBasedOffset }, (_, i) => ({
      key: `empty-${i}`,
      value: null as number | null,
    }));
    const days = Array.from({ length: daysInMonth }, (_, i) => ({
      key: `day-${i + 1}`,
      value: i + 1,
    }));

    return {
      monthLabel: label,
      cells: [...leading, ...days],
    };
  }, [month, year]);

  const goPrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const goNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  return (
    <SketchCard
      title="Event Calendar"
      titleColor="#f7f7f7"
      className="border-0 bg-[#2F5FA1] min-h-96"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <button
          onClick={goPrevMonth}
          aria-label="Previous month"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white/85 hover:bg-white/20"
        >
          <ChevronLeft size={14} />
        </button>

        <div className="flex items-center gap-1.5">
          <select
            value={month}
            onChange={(e) =>
              setViewDate(new Date(year, Number(e.target.value), 1))
            }
            className="rounded-md border border-white/20 bg-white/10 px-2 py-1 text-xs text-white/90 outline-none"
          >
            {monthOptions.map((monthLabel, idx) => (
              <option key={monthLabel} value={idx} className="text-[#1A1020]">
                {monthLabel}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) =>
              setViewDate(new Date(Number(e.target.value), month, 1))
            }
            className="rounded-md border border-white/20 bg-white/10 px-2 py-1 text-xs text-white/90 outline-none"
          >
            {yearOptions.map((yearValue) => (
              <option key={yearValue} value={yearValue} className="text-[#1A1020]">
                {yearValue}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={goNextMonth}
          aria-label="Next month"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white/85 hover:bg-white/20"
        >
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="mb-3 flex items-center justify-between">
        <div className="body-font text-xs font-medium text-white/70">{monthLabel}</div>
        <span className="rounded-full border border-white/20 bg-white/10 px-2 py-1 body-font text-[11px] text-white/80">
          {secondTabLabel}
        </span>
      </div>

      <div className="mb-2 grid grid-cols-7 gap-2">
        {["MO", "TU", "WE", "TH", "FR", "SA", "SU"].map((label) => (
          <div
            key={label}
            className="text-center body-font text-[11px] font-medium text-white/45"
          >
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2 text-center">
        {cells.map((cell) => {
          if (cell.value === null) {
            return <div key={cell.key} className="h-8 w-8" />;
          }

          const isToday =
            cell.value === today.getDate() &&
            month === today.getMonth() &&
            year === today.getFullYear();

          const highlight = highlights.find((h) => h.day === cell.value);

          return (
            <div key={cell.key} className="relative mx-auto h-8 w-8">
              <div
                className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full body-font text-sm ${
                  isToday
                    ? "bg-[#F7DD7D] text-[#1A1020] font-semibold"
                    : "bg-white/10 text-white/75"
                }`}
              >
                {cell.value}
              </div>
              {highlight ? (
                <span
                  className={`absolute -bottom-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${highlight.color}`}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </SketchCard>
  );
}
