import { BookOpenCheck, GraduationCap, UsersRound } from "lucide-react";
import type { DashboardStatsProps } from "./DashboardSketch";

export default function WorkforceWidget({ stats, isLoading }: DashboardStatsProps) {
  const studentTeacherRatio =
    (stats?.totalTeachers ?? 0) > 0
      ? Math.round((stats?.totalStudents ?? 0) / (stats?.totalTeachers ?? 1))
      : 0;
  const workforce = [
    {
      label: "Active teachers",
      value: stats?.totalTeachers?.toString() ?? "0",
      note: "Teaching workforce",
      Icon: UsersRound,
      tone: "text-[#406AAF]",
      iconTone: "bg-[#EAF1FB]",
    },
    {
      label: "Active classes",
      value: stats?.activeClasses?.toString() ?? "0",
      note: "Current class groups",
      Icon: BookOpenCheck,
      tone: "text-emerald-700",
      iconTone: "bg-emerald-50",
    },
    {
      label: "Students / teacher",
      value: studentTeacherRatio.toString(),
      note: "Current staffing ratio",
      Icon: GraduationCap,
      tone: "text-violet-700",
      iconTone: "bg-violet-50",
    },
  ];

  return (
    <section className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5">
      <h3 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
        Workforce capacity
      </h3>
      <p className="body-font mt-1 text-xs text-zinc-500">
        Staffing coverage against the current student population.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {workforce.map(({ label, value, note, Icon, tone, iconTone }) => (
          <div key={label} className="rounded-xl border border-zinc-100 bg-[#F9FAFC] p-3">
            <div className={`mb-3 flex h-8 w-8 items-center justify-center rounded-lg ${iconTone}`}>
              <Icon size={15} className={tone} />
            </div>
            <p className={`atlas-font text-2xl font-black tracking-tight ${tone}`}>
              {isLoading ? "—" : value}
            </p>
            <p className="body-font mt-1 text-xs font-medium text-zinc-600">{label}</p>
            <p className="body-font mt-1 text-xs text-zinc-400">{note}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
