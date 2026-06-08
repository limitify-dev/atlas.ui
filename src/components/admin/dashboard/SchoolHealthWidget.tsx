'use client';

import SketchCard from "@/components/admin/common/SketchCard";
import { useDashboardStats } from "@/hooks/useDashboardStats";

const learningAreas = [
  { name: "Mathematics", coverage: 84 },
  { name: "Languages", coverage: 77 },
  { name: "Sciences", coverage: 81 },
  { name: "Humanities", coverage: 74 },
  { name: "Digital Literacy", coverage: 69 },
];

export default function SchoolHealthWidget() {
  const { data: stats, isLoading } = useDashboardStats();

  const schoolHealth = [
    { label: "Attendance (Today)", value: stats?.attendanceRate || "0%", trend: stats?.attendanceChange || "0%", color: "#406AAF" },
    { label: "Curriculum Coverage", value: "81%", trend: "+4%", color: "#427AB5" },
    { label: "Pass Rate (Term)", value: "86%", trend: "+3%", color: "#2E8C6A" },
    { label: "Competency Risk", value: stats?.activeIncidents || "0", trend: "-2", color: "#B45309" },
  ];

  return (
    <SketchCard title="School Health" className="rounded-2xl bg-[#F8FAFD] p-4 shadow-none">
      <div className="grid gap-2 sm:grid-cols-2">
        {schoolHealth.map((item) => (
          <div key={item.label} className="rounded-xl bg-white/85 p-3">
            <p className="body-font text-xs text-zinc-500">{item.label}</p>
            <div className="mt-1.5 flex items-end justify-between">
              <p className="atlas-font text-2xl font-black tracking-tight text-[#1A1020]">
                {isLoading ? "—" : item.value}
              </p>
              <span className="body-font text-xs font-semibold" style={{ color: item.color }}>
                {item.trend}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-zinc-200/80 pt-4">
        <p className="body-font text-xs font-semibold text-zinc-600">Coverage by Learning Area</p>
        <div className="mt-3 space-y-2.5">
          {learningAreas.map((item) => (
            <div key={item.name}>
              <div className="mb-1 flex items-center justify-between body-font text-xs">
                <span className="text-zinc-500">{item.name}</span>
                <span className="font-semibold text-[#1A1020]">{item.coverage}%</span>
              </div>
              <div className="h-2 rounded-full bg-white">
                <div
                  className="h-2 rounded-full bg-[#406AAF]"
                  style={{ width: `${item.coverage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </SketchCard>
  );
}
