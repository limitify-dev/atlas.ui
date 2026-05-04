"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import {
  ChevronDown,
  ChevronLeft,
  BookOpen,
  CalendarCheck,
  Clock3,
  Users,
} from "lucide-react";
import Link from "next/link";
import TeacherBioSketch from "@/components/admin/teachers/TeacherBioSketch";
import SketchPill from "@/components/admin/common/SketchPill";

function Pills({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex gap-1.5 flex-wrap">
      {options.map((o) => (
        <button
          key={o}
          onClick={() => onChange(o)}
          className={`px-3 py-1 rounded-full text-xs font-medium body-font transition-all ${
            value === o
              ? "bg-[#406AAF] text-white"
              : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

function Select({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none body-font text-xs border border-zinc-200 rounded-lg pl-3 pr-7 py-1.5 text-zinc-600 bg-white outline-none focus:border-[#406AAF] cursor-pointer transition-colors"
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown
        size={12}
        className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
      />
    </div>
  );
}

function CardShell({
  title,
  filters,
  children,
}: {
  title: string;
  filters?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-white border border-zinc-200/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
          {title}
        </h3>
        {filters}
      </div>
      {children}
    </div>
  );
}

function DataTable({
  columns,
  rows,
  minWidth = "560px",
}: {
  columns: string[];
  rows: ReactNode[][];
  minWidth?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full body-font text-sm" style={{ minWidth }}>
        <thead>
          <tr className="text-left text-zinc-400">
            {columns.map((col) => (
              <th key={col} className="px-4 py-2.5 font-medium">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-zinc-100 text-[#1A1020]">
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-3 align-middle">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function OverviewTab() {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Lesson Completion",
            value: "94%",
            sub: "Of planned syllabus",
            dot: "#406AAF",
          },
          {
            label: "Student Feedback",
            value: "4.6 / 5",
            sub: "From 128 responses",
            dot: "#F7DD7D",
          },
          {
            label: "Assessment Turnaround",
            value: "2.1 days",
            sub: "Avg grading time",
            dot: "#F7DD7D",
          },
          {
            label: "Class Pass Rate",
            value: "86%",
            sub: "+4% vs last term",
            dot: "#427AB5",
          },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl bg-white border border-zinc-200/70 p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="body-font text-xs text-zinc-400">{s.label}</p>
              <span className="mt-0.5 h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: s.dot }} />
            </div>
            <p className="atlas-font mt-2 text-2xl font-black text-[#1A1020]">{s.value}</p>
            <p className="body-font mt-1 text-xs text-zinc-400">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="rounded-2xl bg-white border border-zinc-200/70 p-4 sm:p-5">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020] mb-4">Academic Overview</h3>
          <div className="space-y-3.5">
            {[
              { name: "Class 10 Blue - Physics", avg: 88, target: 85, color: "#406AAF" },
              { name: "Class 11 Pink - Physics", avg: 84, target: 82, color: "#427AB5" },
              { name: "Class 10 Blue - Math Support", avg: 79, target: 80, color: "#F7DD7D" },
              { name: "Lab Practical Outcomes", avg: 91, target: 88, color: "#F7DD7D" },
            ].map((s) => {
              const reached = s.avg >= s.target;
              return (
                <div key={s.name} className="space-y-1.5">
                  <div className="flex items-center justify-between body-font text-xs gap-3">
                    <span className="text-zinc-500 truncate">{s.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-zinc-400">{s.avg}%</span>
                      {reached ? (
                        <SketchPill tone="good">Target Reached</SketchPill>
                      ) : (
                        <SketchPill tone="warn">Target {s.target}%</SketchPill>
                      )}
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-100">
                    <div className="h-1.5 rounded-full" style={{ width: `${s.avg}%`, backgroundColor: s.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-zinc-200/70 p-4 sm:p-5">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020] mb-4">Teacher Highlights</h3>
          <div className="divide-y divide-zinc-100">
            {[
              ["Mentorship sessions", "12 this month", "good"],
              ["Lesson plans submitted", "100% on time", "good"],
              ["Parent meeting completion", "8 / 10", "warn"],
              ["Professional development", "2 workshops completed", "good"],
            ].map(([label, value, tone], i) => (
              <div key={i} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div>
                  <p className="body-font text-xs font-medium text-[#1A1020]">{label}</p>
                  <p className="body-font text-xs text-zinc-400">{value}</p>
                </div>
                <SketchPill tone={tone as "good" | "warn"}>{tone === "good" ? "On Track" : "Review"}</SketchPill>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function AcademicsTab() {
  const [term, setTerm] = useState("Term 2");

  return (
    <div className="space-y-4">
      <CardShell
        title="Class Exam Outcomes"
        filters={
          <Select
            options={["Term 2", "Term 1", "Term 3"]}
            value={term}
            onChange={setTerm}
          />
        }
      >
        <DataTable
          columns={["Class", "Subject", "Avg Score", "Pass Rate", "Target", "Status"]}
          rows={[
            ["10 Blue", "Physics", "88%", "91%", "85%", <SketchPill key="1" tone="good">Reached</SketchPill>],
            ["11 Pink", "Physics", "84%", "86%", "82%", <SketchPill key="2" tone="good">Reached</SketchPill>],
            ["10 Blue", "Math Support", "79%", "74%", "80%", <SketchPill key="3" tone="warn">Below</SketchPill>],
          ]}
          minWidth="760px"
        />
      </CardShell>

      <CardShell title="Assignments & Feedback Cycle">
        <DataTable
          columns={["Class", "Assigned", "Graded", "Avg Turnaround", "Completion", "Notes"]}
          rows={[
            ["10 Blue", "14", "14", "1.8 days", "96%", "Strong response"],
            ["11 Pink", "10", "9", "2.4 days", "90%", "1 pending review"],
            ["10 Blue (Support)", "8", "8", "2.1 days", "84%", "Needs follow-up"],
          ]}
          minWidth="760px"
        />
      </CardShell>
    </div>
  );
}

function PerformanceTab() {
  const [period, setPeriod] = useState("This Term");

  return (
    <div className="space-y-4">
      <CardShell
        title="Performance Indicators"
        filters={<Select options={["This Term", "Last Term", "Year"]} value={period} onChange={setPeriod} />}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["Observation Score", "4.5 / 5", "Pedagogy + delivery"],
            ["Student Engagement", "87%", "Average participation"],
            ["Learning Growth", "+6%", "Compared to baseline"],
          ].map(([k, v, d]) => (
            <div key={k} className="rounded-xl bg-zinc-50 p-3">
              <p className="body-font text-xs text-zinc-500">{k}</p>
              <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{v}</p>
              <p className="body-font mt-1 text-xs text-zinc-400">{d}</p>
            </div>
          ))}
        </div>
      </CardShell>

      <CardShell title="Coaching & Development Goals">
        <DataTable
          columns={["Goal", "Owner", "Target Date", "Progress", "Status"]}
          rows={[
            ["Increase class participation", "Teacher", "30 Mar 2026", "75%", <SketchPill key="g1" tone="warn">In Progress</SketchPill>],
            ["Improve lab report quality", "Teacher + Dept", "15 Apr 2026", "62%", <SketchPill key="g2" tone="warn">In Progress</SketchPill>],
            ["Complete digital assessment training", "Teacher", "10 Feb 2026", "100%", <SketchPill key="g3" tone="good">Completed</SketchPill>],
          ]}
          minWidth="760px"
        />
      </CardShell>
    </div>
  );
}

function AttendanceTab() {
  const [month, setMonth] = useState("Feb 2026");

  return (
    <div className="space-y-4">
      <CardShell
        title="Attendance & Workload"
        filters={<Select options={["Feb 2026", "Jan 2026", "Dec 2025"]} value={month} onChange={setMonth} />}
      >
        <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-center">
          <div className="mx-auto h-44 w-44 rounded-full border-[28px] border-[#406AAF] border-r-[#F7DD7D] border-b-[#F7DD7D] border-l-[#FFE8BE]" />

          <div className="space-y-3">
            {[
              ["Present", "94%", "18 days", "#406AAF"],
              ["Late", "4%", "1 day", "#F7DD7D"],
              ["Leave", "2%", "1 day", "#FFE8BE"],
            ].map(([name, pct, days, color]) => (
              <div key={name} className="flex items-center justify-between body-font text-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color as string }} />
                  <span className="text-zinc-600">{name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-zinc-400 text-xs">{days}</span>
                  <span className="font-semibold text-[#1A1020]">{pct}</span>
                </div>
              </div>
            ))}
            <div className="pt-1">
              <div className="flex items-center justify-between body-font text-xs text-zinc-500">
                <span>Weekly Load</span>
                <span>24 / 28 periods</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-zinc-100 overflow-hidden">
                <div className="h-full rounded-full bg-[#406AAF]" style={{ width: "86%" }} />
              </div>
            </div>
          </div>
        </div>
      </CardShell>

      <CardShell title="Check-in Log">
        <DataTable
          columns={["Date", "Time In", "Time Out", "Status", "Notes"]}
          rows={[
            ["20 Feb 2026", "07:42", "16:11", <SketchPill key="a1" tone="good">Present</SketchPill>, "On time"],
            ["19 Feb 2026", "08:09", "15:58", <SketchPill key="a2" tone="warn">Late</SketchPill>, "Traffic delay"],
            ["18 Feb 2026", "07:46", "16:07", <SketchPill key="a3" tone="good">Present</SketchPill>, "On time"],
            ["17 Feb 2026", "—", "—", <SketchPill key="a4" tone="bad">Leave</SketchPill>, "Medical leave"],
          ]}
          minWidth="700px"
        />
      </CardShell>
    </div>
  );
}

function LogisticsTab() {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-white border border-zinc-200/70 p-3.5">
          <p className="body-font text-xs text-zinc-400">Staff Card</p>
          <p className="atlas-font mt-1.5 text-xl font-black text-[#1A1020]">Active</p>
          <p className="body-font mt-1 text-xs text-zinc-400">TC-204-SCI</p>
        </div>
        <div className="rounded-2xl bg-white border border-zinc-200/70 p-3.5">
          <p className="body-font text-xs text-zinc-400">Assigned Classroom</p>
          <p className="atlas-font mt-1.5 text-xl font-black text-[#1A1020]">Lab 2</p>
          <p className="body-font mt-1 text-xs text-zinc-400">Mon-Fri schedule</p>
        </div>
        <div className="rounded-2xl bg-white border border-zinc-200/70 p-3.5">
          <p className="body-font text-xs text-zinc-400">Club Duty</p>
          <p className="atlas-font mt-1.5 text-xl font-black text-[#1A1020]">Science Club</p>
          <p className="body-font mt-1 text-xs text-zinc-400">Weekly mentor</p>
        </div>
      </div>

      <CardShell title="Assigned Resources">
        <DataTable
          columns={["Resource", "Tag", "Assigned", "Return", "Status"]}
          rows={[
            ["Laptop", "LP-44", "12 Jan 2026", "—", <SketchPill key="r1" tone="good">In Use</SketchPill>],
            ["Projector", "PJ-12", "14 Jan 2026", "—", <SketchPill key="r2" tone="good">In Use</SketchPill>],
            ["Lab Kit", "LB-02", "20 Jan 2026", "30 Apr 2026", <SketchPill key="r3" tone="warn">Due</SketchPill>],
          ]}
          minWidth="700px"
        />
      </CardShell>

      <CardShell title="Administrative Notes">
        <DataTable
          columns={["Date", "Type", "Details", "Owner"]}
          rows={[
            ["05 Feb 2026", "Classroom Change", "Moved from Lab 1 to Lab 2", "Admin"],
            ["18 Jan 2026", "Duty Update", "Added science club mentor role", "Principal"],
            ["09 Jan 2026", "ID Renewed", "Staff card renewed for 12 months", "HR"],
          ]}
          minWidth="700px"
        />
      </CardShell>
    </div>
  );
}

const TABS = ["Overview", "Academics", "Performance", "Attendance", "Logistics"] as const;
type Tab = (typeof TABS)[number];

export default function TeachersSectionSketch() {
  const [activeTab, setActiveTab] = useState<Tab>("Overview");

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Link href="/teachers" className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-400 hover:text-[#1A1020] transition-colors">
        <ChevronLeft size={15} />
        Back to Teachers
      </Link>

      <div className="grid gap-4 xl:items-start xl:grid-cols-[330px_minmax(0,1fr)]">
        <aside className="min-w-0 xl:sticky xl:top-6 xl:self-start">
          <TeacherBioSketch />
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="flex items-center gap-1 bg-zinc-50 border border-zinc-200/70 rounded-2xl p-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`whitespace-nowrap shrink-0 px-4 py-2 rounded-xl text-sm font-medium body-font transition-all ${
                  activeTab === tab
                    ? "bg-white text-[#1A1020] shadow-sm"
                    : "text-zinc-400 hover:text-zinc-600"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {activeTab === "Overview" && <OverviewTab />}
          {activeTab === "Academics" && <AcademicsTab />}
          {activeTab === "Performance" && <PerformanceTab />}
          {activeTab === "Attendance" && <AttendanceTab />}
          {activeTab === "Logistics" && <LogisticsTab />}
        </section>
      </div>
    </div>
  );
}
