"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarClock } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import { TableSkeleton } from "@/components/ui/Skeletons";
import { getMyTeacherProfile, type MyTeacherProfile } from "@/lib/teacher-portal";
import {
  WEEK_DAYS,
  getMyTimetable,
  getPeriods,
  type TimetableEntry,
  type TimetablePeriod,
} from "@/lib/timetable";

export default function TeacherTimetablePage() {
  const [profile, setProfile] = useState<MyTeacherProfile | null>(null);
  const [periods, setPeriods] = useState<TimetablePeriod[]>([]);
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([getMyTeacherProfile(), getPeriods(), getMyTimetable()])
      .then(([p, pr, e]) => {
        if (p.status === "fulfilled") setProfile(p.value);
        if (pr.status === "fulfilled") setPeriods(pr.value);
        if (e.status === "fulfilled") setEntries(e.value);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const entryByCell = useMemo(() => {
    const map = new Map<string, TimetableEntry>();
    for (const e of entries) map.set(`${e.dayOfWeek}|${e.periodId}`, e);
    return map;
  }, [entries]);

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6">
        <TableSkeleton columns={6} minWidth="760px" />
      </div>
    );
  }

  const noClasses = (profile?.sections.length ?? 0) === 0;
  const hasPeriods = periods.length > 0;

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">My Timetable</h1>
        <p className="body-font mt-0.5 text-sm text-zinc-500">
          Your weekly lesson schedule. Contact an administrator to make changes.
        </p>
      </div>

      {noClasses ? (
        <SketchCard className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="body-font text-xs font-semibold text-amber-800">
            You are not assigned to any classes yet. An administrator must assign your classrooms and
            subjects before your timetable appears here.
          </p>
        </SketchCard>
      ) : !hasPeriods ? (
        <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-10 text-center">
          <CalendarClock size={22} className="mx-auto mb-3 text-zinc-300" />
          <p className="body-font text-sm font-semibold text-zinc-600">No time periods set up</p>
          <p className="body-font mt-1 text-xs text-zinc-400">
            Your school hasn't defined the daily periods yet.
          </p>
        </SketchCard>
      ) : (
        <SketchCard className="rounded-xl bg-white p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-245 border-collapse body-font text-xs">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 border-b border-zinc-200 bg-white px-3 py-3 text-left font-semibold text-zinc-500">
                    Period
                  </th>
                  {WEEK_DAYS.map((d) => (
                    <th
                      key={d.value}
                      className="border-b border-l border-zinc-100 px-3 py-3 text-left font-semibold text-zinc-500"
                    >
                      {d.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periods.map((period) =>
                  period.isBreak ? (
                    <tr key={period.id} className="bg-amber-50/50">
                      <td className="sticky left-0 z-10 border-b border-zinc-100 bg-amber-50/50 px-3 py-2 font-semibold text-amber-700">
                        {period.label}
                        <span className="block text-[10px] font-normal text-amber-600">
                          {period.startTime}–{period.endTime}
                        </span>
                      </td>
                      <td colSpan={WEEK_DAYS.length} className="border-b border-l border-zinc-100 px-3 py-2 text-amber-600">
                        Break
                      </td>
                    </tr>
                  ) : (
                    <tr key={period.id}>
                      <td className="sticky left-0 z-10 border-b border-zinc-100 bg-white px-3 py-2 font-semibold text-[#1A1020]">
                        {period.label}
                        <span className="block text-[10px] font-normal text-zinc-400">
                          {period.startTime}–{period.endTime}
                        </span>
                      </td>
                      {WEEK_DAYS.map((d) => {
                        const entry = entryByCell.get(`${d.value}|${period.id}`);
                        return (
                          <td key={d.value} className="border-b border-l border-zinc-100 px-1.5 py-1.5 align-top">
                            {entry ? (
                              <div className="rounded-lg border border-[#CFE1F7] bg-[#EEF4FB] px-2.5 py-2">
                                <p className="font-semibold text-[#1A1020]">
                                  {entry.subject?.name ?? "Lesson"}
                                </p>
                                <p className="text-[10px] text-zinc-500">
                                  {entry.section
                                    ? `${entry.section.grade?.code ? `${entry.section.grade.code} ` : ""}${entry.section.name}`
                                    : ""}
                                  {entry.room ? ` · ${entry.room}` : ""}
                                </p>
                              </div>
                            ) : (
                              <div className="rounded-lg border border-dashed border-zinc-100 px-2.5 py-2 text-zinc-300">
                                <span className="text-[11px]">—</span>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </SketchCard>
      )}
    </div>
  );
}
