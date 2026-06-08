"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import {
  ChevronDown,
  ChevronLeft,
  BookOpen,
  CalendarCheck,
  DollarSign,
} from "lucide-react";
import Link from "next/link";
import StudentBioSketch from "@/components/admin/students/StudentBioSketch";
import SketchPill from "@/components/admin/common/SketchPill";

// ── primitives ────────────────────────────────────────────────────────────────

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

// ── tabs ──────────────────────────────────────────────────────────────────────

function OverviewTab() {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Attendance Rate",
            value: "92%",
            sub: "+2% vs last month",
            dot: "#406AAF",
          },
          {
            label: "Assignments Done",
            value: "18 / 21",
            sub: "3 pending",
            dot: "#F7DD7D",
          },
          {
            label: "Exam Average",
            value: "B+",
            sub: "Top 15% of class",
            dot: "#F7DD7D",
          },
          {
            label: "Outstanding Fees",
            value: "$512",
            sub: "Due 15 Mar",
            dot: "#F7DD7D",
          },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-lg bg-white border border-zinc-200/70 p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="body-font text-xs text-zinc-400">{s.label}</p>
              <span
                className="mt-0.5 h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: s.dot }}
              />
            </div>
            <p className="atlas-font mt-2 text-2xl font-black text-[#1A1020]">
              {s.value}
            </p>
            <p className="body-font mt-1 text-xs text-zinc-400">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-lg bg-white border border-zinc-200/70 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen size={13} className="text-[#406AAF]" />
            <span className="atlas-font text-sm font-black text-[#1A1020]">
              Academic
            </span>
          </div>
          {[
            ["Last Exam", "A — Maths (89%)"],
            ["Term Average", "B+ (87%)"],
            ["Class Rank", "4th / 32"],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between text-xs body-font">
              <span className="text-zinc-400">{k}</span>
              <span className="font-medium text-[#1A1020]">{v}</span>
            </div>
          ))}
          <div className="flex justify-between text-xs body-font items-center">
            <span className="text-zinc-400">Pending</span>
            <SketchPill tone="warn">3 assignments</SketchPill>
          </div>
        </div>

        <div className="rounded-lg bg-white border border-zinc-200/70 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <CalendarCheck size={13} className="text-[#F7DD7D]" />
            <span className="atlas-font text-sm font-black text-[#1A1020]">
              Attendance
            </span>
          </div>
          <div className="flex justify-between text-xs body-font">
            <span className="text-zinc-400">This Month</span>
            <span className="font-medium text-[#1A1020]">92%</span>
          </div>
          <div className="w-full rounded-full bg-zinc-100 h-1.5">
            <div
              className="h-1.5 rounded-full bg-[#406AAF]"
              style={{ width: "92%" }}
            />
          </div>
          <div className="flex justify-between text-xs body-font items-center">
            <span className="text-zinc-400">Last check-in</span>
            <SketchPill tone="good">Present — today</SketchPill>
          </div>
        </div>

        <div className="rounded-lg bg-white border border-zinc-200/70 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <DollarSign size={13} className="text-emerald-500" />
            <span className="atlas-font text-sm font-black text-[#1A1020]">
              Finance
            </span>
          </div>
          {[
            ["Paid This Term", "$1,040"],
            ["Next Due", "15 Mar 2026"],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between text-xs body-font">
              <span className="text-zinc-400">{k}</span>
              <span className="font-medium text-[#1A1020]">{v}</span>
            </div>
          ))}
          <div className="flex justify-between text-xs body-font items-center">
            <span className="text-zinc-400">Outstanding</span>
            <span className="font-semibold text-rose-500 text-xs">$512</span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_272px]">
        <div className="rounded-lg bg-white border border-zinc-200/70 p-4 sm:p-5">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020] mb-4">
            Subject Performance
          </h3>
          <div className="space-y-3.5">
            {[
              { name: "Mathematics", grade: "A", pct: 89, color: "#406AAF" },
              {
                name: "English Language",
                grade: "A+",
                pct: 93,
                color: "#406AAF",
              },
              { name: "Physics", grade: "B", pct: 78, color: "#F7DD7D" },
              { name: "Chemistry", grade: "A", pct: 88, color: "#406AAF" },
              { name: "Biology", grade: "B+", pct: 82, color: "#F7DD7D" },
              { name: "History", grade: "C+", pct: 70, color: "#F7DD7D" },
            ].map((s) => (
              <div key={s.name} className="space-y-1.5">
                <div className="flex items-center justify-between body-font text-xs">
                  <span className="text-zinc-500">{s.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-zinc-400">{s.pct}%</span>
                    <span className="font-semibold text-[#1A1020] w-6 text-center">
                      {s.grade}
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-zinc-100">
                  <div
                    className="h-1.5 rounded-full"
                    style={{ width: `${s.pct}%`, backgroundColor: s.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg bg-white border border-zinc-200/70 p-4 sm:p-5">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020] mb-4">
            Recent Activity
          </h3>
          <div className="divide-y divide-zinc-100">
            {[
              {
                color: "#F7DD7D",
                label: "Exam result posted",
                detail: "Physics — B (78%)",
                time: "2d ago",
              },
              {
                color: "#F7DD7D",
                label: "Assignment submitted",
                detail: "Algebra Worksheet · 18/20",
                time: "3d ago",
              },
              {
                color: "#406AAF",
                label: "Marked present",
                detail: "Mon 20 Feb, 08:03",
                time: "Today",
              },
              {
                color: "#F7DD7D",
                label: "Fee payment received",
                detail: "Lab Fee — $55",
                time: "5d ago",
              },
              {
                color: "#F7DD7D",
                label: "Assignment overdue",
                detail: "Essay: Climate",
                time: "1w ago",
              },
              {
                color: "#406AAF",
                label: "Exam result posted",
                detail: "English — A+ (93%)",
                time: "2w ago",
              },
            ].map((e, i) => (
              <div
                key={i}
                className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <span
                  className="mt-1 h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: e.color }}
                />
                <div className="min-w-0 flex-1">
                  <p className="body-font text-xs font-medium text-[#1A1020] leading-tight">
                    {e.label}
                  </p>
                  <p className="body-font text-xs text-zinc-400 mt-0.5">
                    {e.detail}
                  </p>
                </div>
                <span className="body-font text-xs text-zinc-300 shrink-0">
                  {e.time}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function AcademicTab() {
  const [term, setTerm] = useState("All Terms");
  const [subject, setSubject] = useState("All");
  const [assignStatus, setAssignStatus] = useState("All");

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Class Rank", value: "4th / 32" },
          { label: "Term Average", value: "87%" },
          { label: "Top Subject", value: "English" },
          { label: "Needs Attention", value: "History" },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-lg bg-white border border-zinc-200/70 p-3.5"
          >
            <p className="body-font text-xs text-zinc-400">{s.label}</p>
            <p className="atlas-font mt-1.5 text-lg font-black text-[#1A1020]">
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <CardShell
        title="Exam Results"
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <Pills
              options={["All", "Maths", "English", "Physics", "Chemistry"]}
              value={subject}
              onChange={setSubject}
            />
            <Select
              options={["All Terms", "Term 1", "Term 2", "Term 3"]}
              value={term}
              onChange={setTerm}
            />
          </div>
        }
      >
        <DataTable
          columns={["Exam ID", "Type", "Subject", "Grade", "%", "Date"]}
          rows={[
            ["EX-221", "Class Test", "Maths", "A", "89", "21 Jul 2022"],
            ["EX-219", "Quarterly Test", "English", "A+", "93", "14 Jun 2022"],
            ["EX-211", "Oral Test", "Physics", "B", "78", "10 Mar 2022"],
            ["EX-203", "Class Test", "Chemistry", "A", "88", "06 Jan 2022"],
          ]}
        />
      </CardShell>

      <CardShell
        title="Assignments"
        filters={
          <Pills
            options={["All", "Submitted", "Pending", "Overdue"]}
            value={assignStatus}
            onChange={setAssignStatus}
          />
        }
      >
        <DataTable
          columns={["ID", "Subject", "Title", "Due Date", "Status", "Score"]}
          rows={[
            [
              "ASS-102",
              "Mathematics",
              "Algebra Worksheet",
              "24 Feb 2026",
              <SketchPill key="s" tone="good">
                Submitted
              </SketchPill>,
              "18 / 20",
            ],
            [
              "ASS-097",
              "English",
              "Essay: Climate",
              "18 Feb 2026",
              <SketchPill key="s" tone="warn">
                Pending
              </SketchPill>,
              "—",
            ],
            [
              "ASS-090",
              "Physics",
              "Motion Lab",
              "12 Feb 2026",
              <SketchPill key="s" tone="good">
                Submitted
              </SketchPill>,
              "16 / 20",
            ],
          ]}
          minWidth="600px"
        />
      </CardShell>
    </div>
  );
}

function AttendanceTab() {
  const [month, setMonth] = useState("Feb 2026");
  const [status, setStatus] = useState("All");

  return (
    <div className="space-y-4">
      <CardShell
        title="Monthly Overview"
        filters={
          <Select
            options={["Feb 2026", "Jan 2026", "Dec 2025", "Nov 2025"]}
            value={month}
            onChange={setMonth}
          />
        }
      >
        <div className="grid gap-6 md:grid-cols-[160px_minmax(0,1fr)] md:items-center">
          <div className="mx-auto h-40 w-40 rounded-full border-26 border-[#406AAF] border-r-[#F7DD7D] border-b-[#F7DD7D] border-l-[#FFE8BE]" />
          <div className="space-y-3">
            {[
              ["Present", "#406AAF", "18 days", "72%"],
              ["Late", "#F7DD7D", "4 days", "16%"],
              ["Absent", "#FFE8BE", "3 days", "12%"],
            ].map(([name, color, days, pct]) => (
              <div
                key={name}
                className="flex items-center justify-between body-font text-sm"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: color as string }}
                  />
                  <span className="text-zinc-600">{name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-zinc-400 text-xs">{days}</span>
                  <span className="font-semibold text-[#1A1020] w-9 text-right">
                    {pct}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardShell>

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Present Days", value: "18", color: "#406AAF" },
          { label: "Late Arrivals", value: "4", color: "#F7DD7D" },
          { label: "Absences", value: "3", color: "#F7DD7D" },
          { label: "Best Streak", value: "9 days", color: "#F7DD7D" },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-2xl bg-white border border-zinc-200/70 p-3.5"
          >
            <div className="flex items-center gap-1.5 mb-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              <p className="body-font text-xs text-zinc-400">{s.label}</p>
            </div>
            <p className="atlas-font text-xl font-black text-[#1A1020]">
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <CardShell
        title="Attendance Log"
        filters={
          <Pills
            options={["All", "Present", "Late", "Absent"]}
            value={status}
            onChange={setStatus}
          />
        }
      >
        <DataTable
          columns={["Date", "Time Range", "Status", "Notes"]}
          rows={[
            [
              "20 Feb 2026",
              "08:03 – 15:28",
              <SketchPill key="s" tone="good">
                Present
              </SketchPill>,
              "On time",
            ],
            [
              "19 Feb 2026",
              "08:21 – 15:11",
              <SketchPill key="s" tone="warn">
                Late
              </SketchPill>,
              "Late by 21 min",
            ],
            [
              "18 Feb 2026",
              "—",
              <SketchPill key="s" tone="bad">
                Absent
              </SketchPill>,
              "No check-in",
            ],
            [
              "17 Feb 2026",
              "08:05 – 15:33",
              <SketchPill key="s" tone="good">
                Present
              </SketchPill>,
              "On time",
            ],
            [
              "16 Feb 2026",
              "08:11 – 15:20",
              <SketchPill key="s" tone="good">
                Present
              </SketchPill>,
              "On time",
            ],
            [
              "15 Feb 2026",
              "08:30 – 15:05",
              <SketchPill key="s" tone="warn">
                Late
              </SketchPill>,
              "Late by 30 min",
            ],
            [
              "14 Feb 2026",
              "—",
              <SketchPill key="s" tone="bad">
                Absent
              </SketchPill>,
              "Parent excuse",
            ],
            [
              "13 Feb 2026",
              "08:02 – 15:31",
              <SketchPill key="s" tone="good">
                Present
              </SketchPill>,
              "On time",
            ],
          ]}
          minWidth="480px"
        />
      </CardShell>
    </div>
  );
}

function FinanceTab() {
  const [term, setTerm] = useState("Term 2 2026");
  const [feeStatus, setFeeStatus] = useState("All");

  return (
    <div className="space-y-4">
      <CardShell
        title="Financial Summary"
        filters={
          <Select
            options={["Term 2 2026", "Term 1 2026", "Term 3 2025"]}
            value={term}
            onChange={setTerm}
          />
        }
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-rose-50 border border-rose-100 p-3">
            <p className="body-font text-xs text-rose-400">Outstanding</p>
            <p className="atlas-font mt-1 text-2xl font-black text-rose-600">
              $512
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3">
            <p className="body-font text-xs text-emerald-500">Paid This Term</p>
            <p className="atlas-font mt-1 text-2xl font-black text-emerald-700">
              $1,040
            </p>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-100 p-3">
            <p className="body-font text-xs text-amber-500">Next Due</p>
            <p className="atlas-font mt-1 text-2xl font-black text-amber-700">
              15 Mar
            </p>
          </div>
        </div>
      </CardShell>

      <CardShell
        title="Fee Items"
        filters={
          <Pills
            options={["All", "Paid", "Due", "Overdue"]}
            value={feeStatus}
            onChange={setFeeStatus}
          />
        }
      >
        <DataTable
          columns={["Item", "Amount", "Due Date", "Status"]}
          rows={[
            [
              "Tuition – Term 2",
              "$420",
              "15 Mar 2026",
              <SketchPill key="s" tone="warn">
                Due
              </SketchPill>,
            ],
            [
              "Transport",
              "$80",
              "15 Mar 2026",
              <SketchPill key="s" tone="warn">
                Due
              </SketchPill>,
            ],
            [
              "Library Fine",
              "$12",
              "28 Feb 2026",
              <SketchPill key="s" tone="bad">
                Overdue
              </SketchPill>,
            ],
            [
              "Lab Fee",
              "$55",
              "02 Feb 2026",
              <SketchPill key="s" tone="good">
                Paid
              </SketchPill>,
            ],
          ]}
          minWidth="440px"
        />
      </CardShell>
    </div>
  );
}

function LibraryTab() {
  const [libStatus, setLibStatus] = useState("All");

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Total Borrowed", value: "14", color: "#406AAF" },
          { label: "Currently Active", value: "2", color: "#F7DD7D" },
          { label: "Overdue", value: "1", color: "#F7DD7D" },
          { label: "Returned", value: "11", color: "#F7DD7D" },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-2xl bg-white border border-zinc-200/70 p-3.5"
          >
            <div className="flex items-center gap-1.5 mb-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              <p className="body-font text-xs text-zinc-400">{s.label}</p>
            </div>
            <p className="atlas-font text-xl font-black text-[#1A1020]">
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <CardShell
        title="Borrowed Books"
        filters={
          <Pills
            options={["All", "Active", "Due Soon", "Overdue", "Returned"]}
            value={libStatus}
            onChange={setLibStatus}
          />
        }
      >
        <DataTable
          columns={["Book ID", "Title", "Borrowed", "Due", "Status"]}
          rows={[
            [
              "BK-401",
              "Algebra Essentials",
              "08 Feb 2026",
              "22 Feb 2026",
              <SketchPill key="s" tone="warn">
                Due Soon
              </SketchPill>,
            ],
            [
              "BK-188",
              "World History",
              "29 Jan 2026",
              "12 Feb 2026",
              <SketchPill key="s" tone="bad">
                Overdue
              </SketchPill>,
            ],
            [
              "BK-244",
              "Physics in Motion",
              "11 Jan 2026",
              "25 Jan 2026",
              <SketchPill key="s" tone="good">
                Returned
              </SketchPill>,
            ],
            [
              "BK-312",
              "The Great Gatsby",
              "05 Jan 2026",
              "19 Jan 2026",
              <SketchPill key="s" tone="good">
                Returned
              </SketchPill>,
            ],
            [
              "BK-290",
              "Chemistry Principles",
              "18 Dec 2025",
              "01 Jan 2026",
              <SketchPill key="s" tone="good">
                Returned
              </SketchPill>,
            ],
            [
              "BK-175",
              "A Brief History of Time",
              "02 Dec 2025",
              "16 Dec 2025",
              <SketchPill key="s" tone="good">
                Returned
              </SketchPill>,
            ],
            [
              "BK-088",
              "Macbeth",
              "14 Nov 2025",
              "28 Nov 2025",
              <SketchPill key="s" tone="good">
                Returned
              </SketchPill>,
            ],
          ]}
          minWidth="520px"
        />
      </CardShell>
    </div>
  );
}

function LogisticsTab() {
  const [uniformStatus, setUniformStatus] = useState("All");

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-white border border-zinc-200/70 p-3.5">
          <p className="body-font text-xs text-zinc-400">Student Card</p>
          <p className="atlas-font mt-1.5 text-xl font-black text-[#1A1020]">
            Active
          </p>
          <p className="body-font mt-1 text-xs text-zinc-400">
            Card ID: ST-1406-11P
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-zinc-200/70 p-3.5">
          <p className="body-font text-xs text-zinc-400">Uniform Kits Issued</p>
          <p className="atlas-font mt-1.5 text-xl font-black text-[#1A1020]">
            5 Items
          </p>
          <p className="body-font mt-1 text-xs text-zinc-400">
            Last issue: 12 Jan 2026
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-zinc-200/70 p-3.5">
          <p className="body-font text-xs text-zinc-400">Pending Returns</p>
          <p className="atlas-font mt-1.5 text-xl font-black text-[#1A1020]">
            1 Item
          </p>
          <p className="body-font mt-1 text-xs text-zinc-400">
            Locker key pending
          </p>
        </div>
      </div>

      <CardShell title="Student Card Details">
        <DataTable
          columns={[
            "Card Number",
            "Issue Date",
            "Expiry Date",
            "Status",
            "Notes",
          ]}
          rows={[
            [
              "ST-1406-11P",
              "12 Jan 2026",
              "12 Jan 2027",
              <SketchPill key="card" tone="good">
                Active
              </SketchPill>,
              "Linked to access gate + library",
            ],
          ]}
          minWidth="700px"
        />
      </CardShell>

      <CardShell
        title="Uniform & Personal Logistics"
        filters={
          <Pills
            options={["All", "Issued", "Needs Replace", "Pending Return"]}
            value={uniformStatus}
            onChange={setUniformStatus}
          />
        }
      >
        <DataTable
          columns={[
            "Item",
            "Size",
            "Qty",
            "Issued Date",
            "Condition",
            "Status",
          ]}
          rows={[
            [
              "Shirt",
              "M",
              "2",
              "12 Jan 2026",
              "Good",
              <SketchPill key="u1" tone="good">
                Issued
              </SketchPill>,
            ],
            [
              "Trouser",
              "32",
              "2",
              "12 Jan 2026",
              "Good",
              <SketchPill key="u2" tone="good">
                Issued
              </SketchPill>,
            ],
            [
              "Sports Kit",
              "M",
              "1",
              "12 Jan 2026",
              "Worn",
              <SketchPill key="u3" tone="warn">
                Needs Replace
              </SketchPill>,
            ],
            [
              "Locker Key",
              "L-09",
              "1",
              "12 Jan 2026",
              "In Use",
              <SketchPill key="u4" tone="bad">
                Pending Return
              </SketchPill>,
            ],
          ]}
          minWidth="760px"
        />
      </CardShell>
    </div>
  );
}

// ── section ───────────────────────────────────────────────────────────────────

const TABS = [
  "Overview",
  "Academic",
  "Attendance",
  "Finance",
  // "Library",
  // "Logistics",
] as const;
type Tab = (typeof TABS)[number];

export default function StudentsSectionSketch() {
  const [activeTab, setActiveTab] = useState<Tab>("Overview");

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Link
        href="/students"
        className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-400 hover:text-[#1A1020] transition-colors"
      >
        <ChevronLeft size={15} />
        Back to Students
      </Link>

      <div className="grid gap-4 xl:items-start xl:grid-cols-[330px_minmax(0,1fr)]">
        <aside className="min-w-0 xl:sticky xl:top-6 xl:self-start">
          <StudentBioSketch />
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
          {activeTab === "Academic" && <AcademicTab />}
          {activeTab === "Attendance" && <AttendanceTab />}
          {activeTab === "Finance" && <FinanceTab />}
          {/* {activeTab === "Library" && <LibraryTab />}
          {activeTab === "Logistics" && <LogisticsTab />} */}
        </section>
      </div>
    </div>
  );
}
