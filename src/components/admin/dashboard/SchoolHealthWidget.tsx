import { Activity, BookOpenCheck, ShieldAlert } from "lucide-react";
import type { DashboardStatsProps } from "./DashboardSketch";

export default function SchoolHealthWidget({ stats, isLoading }: DashboardStatsProps) {
  const attendanceRate = Number.parseFloat(stats?.attendanceRate ?? "0") || 0;
  const schoolDays = (stats?.weeklyChartData ?? [])
    .filter((day) => {
      const weekday = new Date(`${day.date}T00:00:00`).getDay();
      return weekday !== 0 && weekday !== 6;
    })
    .slice(-5);
  const hasWeeklyAttendance = schoolDays.some((day) => day.total > 0);

  return (
    <section className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="atlas-font mt-1 text-lg font-black text-[#1A1020]">
            Attendance overview
          </h2>
          <p className="body-font mt-1 text-xs text-zinc-500">
            Daily coverage and submitted registers this week.
          </p>
        </div>
        <span className="body-font rounded-full bg-[#EEF4FC] px-2.5 py-1 text-xs font-semibold text-[#406AAF]">
          {isLoading ? "Loading…" : `${stats?.attendanceChange ?? "0%"} vs yesterday`}
        </span>
      </div>

      <div className="mt-5">
        <div>
          <div className="flex items-center justify-between gap-3">
            <p className="body-font text-xs font-semibold text-zinc-600">
              Weekday register rate
            </p>
            <p className="body-font text-[11px] text-zinc-400">
              Present / marked
            </p>
          </div>
          {isLoading ? (
            <div className="mt-4 h-28 animate-pulse rounded-xl bg-zinc-100" />
          ) : hasWeeklyAttendance ? (
            <div className="mt-3 flex h-32 items-end gap-3">
              {schoolDays.map((day) => (
                <div key={day.date} className="flex h-full min-w-0 flex-1 flex-col justify-end">
                  <p className="body-font mb-1 text-center text-[11px] font-semibold text-zinc-600">
                    {day.rate}%
                  </p>
                  <div className="flex h-24 items-end overflow-hidden rounded-lg bg-[#F2F5F9]">
                    <div
                      className="w-full rounded-lg bg-[#406AAF]"
                      style={{ height: `${Math.max(day.rate, day.total > 0 ? 6 : 0)}%` }}
                    />
                  </div>
                  <p className="body-font mt-1.5 text-center text-[11px] text-zinc-400">
                    {day.day}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 flex h-32 items-center justify-center rounded-xl border border-dashed border-zinc-200 bg-[#FAFBFD] px-4 text-center">
              <p className="body-font text-xs text-zinc-400">
                No registers have been submitted this week.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-2 border-t border-zinc-100 pt-4 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-xl bg-[#F7F9FC] px-3 py-2.5">
          <BookOpenCheck size={17} className="text-[#406AAF]" />
          <div>
            <p className="body-font text-[11px] text-zinc-400">Active classes</p>
            <p className="atlas-font text-base font-black text-[#1A1020]">
              {isLoading ? "—" : stats?.activeClasses ?? 0}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl bg-[#F7F9FC] px-3 py-2.5">
          <ShieldAlert size={17} className="text-amber-600" />
          <div>
            <p className="body-font text-[11px] text-zinc-400">Open incidents</p>
            <p className="atlas-font text-base font-black text-[#1A1020]">
              {isLoading ? "—" : stats?.activeIncidents ?? 0}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
