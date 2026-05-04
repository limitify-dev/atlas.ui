"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  FileDown,
  Flag,
  ShieldCheck,
  Upload,
} from "lucide-react";
import AcademicsActionButton from "@/components/admin/academics/shared/AcademicsActionButton";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";

type MilestoneStatus = "Completed" | "Due Soon" | "At Risk" | "Overdue";

type MilestoneRow = {
  id: string;
  item: string;
  due: string;
  owner: string;
  status: MilestoneStatus;
};

type BehindRow = {
  className: string;
  subject: string;
  planned: string;
  actual: string;
  variance: string;
  owner: string;
  status: "At Risk" | "Overdue" | "Watch";
};

type InterventionRow = {
  id: string;
  issue: string;
  severity: "Critical" | "High" | "Medium";
  owner: string;
  due: string;
  status: "Open" | "In Progress" | "Escalated";
};

const planningMilestones: MilestoneRow[] = [
  {
    id: "M-001",
    item: "S1 Mathematics Unit 4 complete",
    due: "Jun 14, 2026",
    owner: "Maths HoD",
    status: "Completed",
  },
  {
    id: "M-014",
    item: "S3 Physics CAT blueprint approved",
    due: "Jun 20, 2026",
    owner: "Science HoD",
    status: "Due Soon",
  },
  {
    id: "M-023",
    item: "S2 English formative portfolio checkpoint",
    due: "Jun 18, 2026",
    owner: "Languages HoD",
    status: "At Risk",
  },
  {
    id: "M-031",
    item: "S5 Chemistry moderation signed off",
    due: "Jun 10, 2026",
    owner: "Exam Office",
    status: "Overdue",
  },
];

const behindScheduleRows: BehindRow[] = [
  {
    className: "S2 Blue",
    subject: "Mathematics",
    planned: "64%",
    actual: "51%",
    variance: "-13%",
    owner: "J. Owino",
    status: "At Risk",
  },
  {
    className: "S3 Gold",
    subject: "Physics",
    planned: "59%",
    actual: "42%",
    variance: "-17%",
    owner: "P. Njoroge",
    status: "Overdue",
  },
  {
    className: "S1 Green",
    subject: "English",
    planned: "61%",
    actual: "58%",
    variance: "-3%",
    owner: "A. Kamau",
    status: "Watch",
  },
  {
    className: "S5 Pink",
    subject: "Chemistry",
    planned: "67%",
    actual: "49%",
    variance: "-18%",
    owner: "M. Otieno",
    status: "Overdue",
  },
];

const interventions: InterventionRow[] = [
  {
    id: "I-004",
    issue: "S3 Gold Physics lagging by 17%",
    severity: "High",
    owner: "Science HoD",
    due: "Jun 17, 2026",
    status: "In Progress",
  },
  {
    id: "I-006",
    issue: "S5 Chemistry moderation overdue",
    severity: "Critical",
    owner: "Exam Office",
    due: "Jun 15, 2026",
    status: "Escalated",
  },
  {
    id: "I-007",
    issue: "S2 Blue Maths pacing gap",
    severity: "Medium",
    owner: "Maths HoD",
    due: "Jun 20, 2026",
    status: "Open",
  },
];

function statusTone(
  status: MilestoneStatus | BehindRow["status"] | InterventionRow["status"],
) {
  if (status === "Completed") return "success" as const;
  if (status === "Due Soon") return "primary" as const;
  if (status === "At Risk") return "warning" as const;
  if (status === "Overdue") return "danger" as const;
  if (status === "Watch") return "neutral" as const;
  if (status === "In Progress") return "primary" as const;
  if (status === "Escalated") return "danger" as const;
  return "neutral" as const;
}

function severityTone(level: InterventionRow["severity"]) {
  if (level === "Critical") return "danger" as const;
  if (level === "High") return "warning" as const;
  return "primary" as const;
}

type TrackerLayer = "planning" | "monitoring" | "interventions";
type TermKey = "term1_2026" | "term2_2026" | "term3_2026";

const termOptions: { value: TermKey; label: string }[] = [
  { value: "term1_2026", label: "Term 1, 2026" },
  { value: "term2_2026", label: "Term 2, 2026" },
  { value: "term3_2026", label: "Term 3, 2026" },
];

const termContext: Record<
  TermKey,
  {
    rebVersion: string;
    uploadedLabel: string;
    dueSoon: number;
    overdue: number;
    atRisk: number;
  }
> = {
  term1_2026: {
    rebVersion: "REB CBC v2025.1",
    uploadedLabel: "Uploaded Jan 12, 2026",
    dueSoon: 5,
    overdue: 2,
    atRisk: 3,
  },
  term2_2026: {
    rebVersion: "REB CBC v2025.2",
    uploadedLabel: "Uploaded May 2, 2026",
    dueSoon: 9,
    overdue: 4,
    atRisk: 6,
  },
  term3_2026: {
    rebVersion: "REB CBC v2025.2",
    uploadedLabel: "Uploaded Sep 1, 2026",
    dueSoon: 7,
    overdue: 1,
    atRisk: 2,
  },
};

export default function CurriculumSetupSketch() {
  const [activeLayer, setActiveLayer] = useState<TrackerLayer>("planning");
  const [selectedTerm, setSelectedTerm] = useState<TermKey>("term2_2026");
  const selectedTermContext = termContext[selectedTerm];

  return (
    <div className="space-y-6">
      <AcademicsSectionHeader
        title="Curriculum Compliance Tracker"
        subtitle="Term-based planning, monitoring, and intervention oversight for REB CBC delivery."
        breadcrumbs={["Academics", "Curriculum Compliance Tracker"]}
        actions={
          <>
            <AcademicsActionButton icon={Upload}>
              Upload REB File
            </AcademicsActionButton>
            <AcademicsActionButton icon={FileDown} tone="dark">
              Export M&E Report
            </AcademicsActionButton>
          </>
        }
      />

      <section className="rounded-2xl bg-[#F8FAFD] p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="term-selector">
              Select term
            </label>
            <select
              id="term-selector"
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value as TermKey)}
              className="rounded-full border border-zinc-200 bg-white px-3 py-1 body-font text-xs font-semibold text-[#1A1020] outline-none focus:border-[#427AB5]"
            >
              {termOptions.map((term) => (
                <option key={term.value} value={term.value}>
                  {term.label}
                </option>
              ))}
            </select>
            <span className="rounded-full bg-white px-3 py-1 body-font text-xs text-zinc-600">
              {selectedTermContext.rebVersion}
            </span>
            <span className="rounded-full bg-white px-3 py-1 body-font text-xs text-zinc-500">
              {selectedTermContext.uploadedLabel}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-amber-100 px-2.5 py-1 body-font text-[11px] font-semibold text-amber-700">
              Due in 7 days: {selectedTermContext.dueSoon}
            </span>
            <span className="rounded-full bg-rose-100 px-2.5 py-1 body-font text-[11px] font-semibold text-rose-700">
              Overdue: {selectedTermContext.overdue}
            </span>
            <span className="rounded-full bg-sky-100 px-2.5 py-1 body-font text-[11px] font-semibold text-sky-700">
              At Risk: {selectedTermContext.atRisk}
            </span>
          </div>
        </div>
      </section>

      <nav className="sticky top-2 z-10 rounded-xl bg-white/90 p-2 backdrop-blur">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveLayer("planning")}
            className={`rounded-lg px-3 py-2 body-font text-xs font-semibold ${
              activeLayer === "planning"
                ? "bg-[#EEF4FB] text-[#406AAF]"
                : "bg-zinc-100 text-zinc-600"
            }`}
          >
            Planning
          </button>
          <button
            onClick={() => setActiveLayer("monitoring")}
            className={`rounded-lg px-3 py-2 body-font text-xs font-semibold ${
              activeLayer === "monitoring"
                ? "bg-[#EEF4FB] text-[#406AAF]"
                : "bg-zinc-100 text-zinc-600"
            }`}
          >
            Monitoring
          </button>
          <button
            onClick={() => setActiveLayer("interventions")}
            className={`rounded-lg px-3 py-2 body-font text-xs font-semibold ${
              activeLayer === "interventions"
                ? "bg-[#EEF4FB] text-[#406AAF]"
                : "bg-zinc-100 text-zinc-600"
            }`}
          >
            Interventions
          </button>
        </div>
      </nav>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          {
            label: "On-Time Coverage",
            value: "78%",
            note: "Target by now: 82%",
          },
          {
            label: "Classes Behind",
            value: "11 / 36",
            note: "Requires catch-up plans",
          },
          {
            label: "Milestones Due Soon",
            value: "9",
            note: "Within next 7 days",
          },
          {
            label: "Overdue Milestones",
            value: "4",
            note: "2 are high priority",
          },
          { label: "Open Interventions", value: "7", note: "3 escalated" },
        ].map((item) => (
          <article key={item.label} className="rounded-xl bg-white p-4">
            <p className="body-font text-xs text-zinc-400">{item.label}</p>
            <p className="atlas-font mt-2 text-2xl font-black tracking-tight text-[#1A1020]">
              {item.value}
            </p>
            <p className="body-font mt-1 text-xs text-zinc-500">{item.note}</p>
          </article>
        ))}
      </section>

      {activeLayer === "planning" ? (
        <section className="rounded-2xl bg-white p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
            <div>
              <h2 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
                Term Planning Layer
              </h2>
              <p className="body-font mt-1 text-xs text-zinc-500">
                Planned milestones, REB mapping readiness, and class-subject
                coverage targets.
              </p>
            </div>
            <AcademicsStatusBadge tone="neutral">
              Read-only REB Curriculum
            </AcademicsStatusBadge>
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="rounded-xl bg-[#F8FAFD] p-3">
              <p className="body-font text-xs font-semibold text-zinc-600">
                Term Milestone Timeline
              </p>
              <div className="mt-2 divide-y divide-zinc-200/80 rounded-lg bg-white px-3">
                {planningMilestones.map((row) => (
                  <article
                    key={row.id}
                    className="grid gap-2 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center"
                  >
                    <span className="body-font text-xs text-zinc-400">
                      {row.id}
                    </span>
                    <div className="min-w-0">
                      <p className="body-font text-sm font-semibold text-[#1A1020]">
                        {row.item}
                      </p>
                      <p className="body-font mt-0.5 text-xs text-zinc-500">
                        Due {row.due} · {row.owner}
                      </p>
                    </div>
                    <AcademicsStatusBadge tone={statusTone(row.status)}>
                      {row.status}
                    </AcademicsStatusBadge>
                  </article>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#F8FAFD] p-3">
              <p className="body-font text-xs font-semibold text-zinc-600">
                REB Upload & Mapping
              </p>
              <div className="mt-2 space-y-2 rounded-lg bg-white p-3 body-font text-xs text-zinc-600">
                <div className="flex items-center justify-between">
                  <span>Curriculum source</span>
                  <span className="font-semibold text-[#1A1020]">
                    REB CBC v2025.2
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Subject codes mapped</span>
                  <span className="font-semibold text-[#1A1020]">68 / 72</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Class mappings complete</span>
                  <span className="font-semibold text-[#1A1020]">36 / 36</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Unmapped items</span>
                  <span className="font-semibold text-amber-700">4</span>
                </div>
              </div>

              <div className="mt-3 rounded-lg bg-white p-3 body-font text-xs text-zinc-600">
                <p className="font-semibold text-[#1A1020]">
                  Ownership Coverage
                </p>
                <p className="mt-1">Milestones with owner: 44 / 48</p>
                <p>Milestones without owner: 4</p>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-[#F8FAFD] p-3">
            <p className="body-font text-xs font-semibold text-zinc-600">
              Coverage Plan Matrix
            </p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-180 body-font text-xs">
                <thead>
                  <tr className="text-left text-zinc-400">
                    {[
                      "Class",
                      "Mathematics",
                      "English",
                      "Physics",
                      "Chemistry",
                      "Overall Planned",
                    ].map((head) => (
                      <th key={head} className="px-3 py-2 font-medium">
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["S1 Green", "62%", "61%", "57%", "54%", "59%"],
                    ["S2 Blue", "64%", "60%", "58%", "56%", "60%"],
                    ["S3 Gold", "59%", "58%", "59%", "55%", "58%"],
                    ["S5 Pink", "67%", "63%", "61%", "67%", "65%"],
                  ].map((row) => (
                    <tr
                      key={row[0]}
                      className="border-t border-zinc-200/80 text-[#1A1020]"
                    >
                      {row.map((cell, cellIndex) => (
                        <td
                          key={`${row[0]}-${cellIndex}`}
                          className="px-3 py-2"
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : null}

      {activeLayer === "monitoring" ? (
        <section className="rounded-2xl bg-white p-4 sm:p-5">
          <div className="mb-4 border-b border-zinc-200/80 pb-3">
            <h2 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
              M&E Monitoring Layer
            </h2>
            <p className="body-font mt-1 text-xs text-zinc-500">
              Planned vs actual coverage, milestone health, and evidence
              updates.
            </p>
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
            <div className="rounded-xl bg-[#F8FAFD] p-3">
              <p className="body-font text-xs font-semibold text-zinc-600">
                Planned vs Actual (This Term)
              </p>
              <div className="mt-3 space-y-3">
                {[
                  ["Week 4", 82, 78],
                  ["Week 6", 88, 79],
                  ["Week 8", 92, 81],
                ].map(([week, planned, actual]) => (
                  <div key={String(week)}>
                    <div className="mb-1 flex items-center justify-between body-font text-[11px] text-zinc-500">
                      <span>{String(week)}</span>
                      <span>
                        Planned {planned}% · Actual {actual}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white">
                      <div
                        className="h-2 rounded-full bg-zinc-300"
                        style={{ width: `${planned}%` }}
                      />
                      <div
                        className="-mt-2 h-2 rounded-full bg-[#406AAF]"
                        style={{ width: `${actual}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#F8FAFD] p-3">
              <p className="body-font text-xs font-semibold text-zinc-600">
                Milestone Status
              </p>
              <div className="mt-2 space-y-2 body-font text-xs text-zinc-600">
                <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                  <span>Completed</span>
                  <strong className="text-[#1A1020]">21</strong>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                  <span>Due Soon</span>
                  <strong className="text-[#1A1020]">9</strong>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                  <span>At Risk</span>
                  <strong className="text-amber-700">6</strong>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                  <span>Overdue</span>
                  <strong className="text-rose-700">4</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-[#F8FAFD] p-3">
            <p className="body-font text-xs font-semibold text-zinc-600">
              Behind Schedule Table
            </p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-180 body-font text-xs">
                <thead>
                  <tr className="text-left text-zinc-400">
                    {[
                      "Class",
                      "Subject",
                      "Planned",
                      "Actual",
                      "Variance",
                      "Owner",
                      "Status",
                    ].map((head) => (
                      <th key={head} className="px-3 py-2 font-medium">
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {behindScheduleRows.map((row) => (
                    <tr
                      key={`${row.className}-${row.subject}`}
                      className="border-t border-zinc-200/80 text-[#1A1020]"
                    >
                      <td className="px-3 py-2">{row.className}</td>
                      <td className="px-3 py-2">{row.subject}</td>
                      <td className="px-3 py-2">{row.planned}</td>
                      <td className="px-3 py-2">{row.actual}</td>
                      <td className="px-3 py-2 font-semibold text-rose-700">
                        {row.variance}
                      </td>
                      <td className="px-3 py-2">{row.owner}</td>
                      <td className="px-3 py-2">
                        <AcademicsStatusBadge tone={statusTone(row.status)}>
                          {row.status}
                        </AcademicsStatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-[#F8FAFD] p-3">
            <p className="body-font text-xs font-semibold text-zinc-600">
              Evidence Log
            </p>
            <div className="mt-2 divide-y divide-zinc-200/80 rounded-lg bg-white px-3">
              {[
                "Jun 12, 2026 · S2 Blue Maths · Weekly lesson log uploaded · J. Owino",
                "Jun 12, 2026 · S3 Gold Physics · CAT draft rubric attached · P. Njoroge",
                "Jun 11, 2026 · S5 Chemistry · Moderation notes pending sign-off · Exam Office",
              ].map((entry) => (
                <p
                  key={entry}
                  className="py-2.5 body-font text-xs text-zinc-600"
                >
                  {entry}
                </p>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {activeLayer === "interventions" ? (
        <section className="rounded-2xl bg-white p-4 sm:p-5">
          <div className="mb-4 border-b border-zinc-200/80 pb-3">
            <h2 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
              Intervention Layer
            </h2>
            <p className="body-font mt-1 text-xs text-zinc-500">
              Corrective action workflow for issues flagged by monitoring.
            </p>
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="rounded-xl bg-[#F8FAFD] p-3">
              <p className="body-font text-xs font-semibold text-zinc-600">
                Priority Intervention Queue
              </p>
              <div className="mt-2 divide-y divide-zinc-200/80 rounded-lg bg-white px-3">
                {interventions.map((item) => (
                  <article key={item.id} className="py-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="body-font text-sm font-semibold text-[#1A1020]">
                          {item.id} · {item.issue}
                        </p>
                        <p className="body-font mt-1 text-xs text-zinc-500">
                          Owner: {item.owner} · Due: {item.due}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <AcademicsStatusBadge
                          tone={severityTone(item.severity)}
                        >
                          {item.severity}
                        </AcademicsStatusBadge>
                        <AcademicsStatusBadge tone={statusTone(item.status)}>
                          {item.status}
                        </AcademicsStatusBadge>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#F8FAFD] p-3">
              <p className="body-font text-xs font-semibold text-zinc-600">
                Escalations Past SLA
              </p>
              <div className="mt-2 space-y-2">
                {[
                  "I-006 · S5 Chemistry moderation overdue by 5 days",
                  "I-001 · S3 Physics practical log not validated",
                ].map((item) => (
                  <div key={item} className="rounded-lg bg-white px-3 py-2">
                    <p className="body-font text-xs text-zinc-700">{item}</p>
                  </div>
                ))}
              </div>

              <div className="mt-3 rounded-lg bg-white px-3 py-2.5">
                <p className="body-font text-xs font-semibold text-[#1A1020]">
                  Escalation Rule
                </p>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  Auto-escalate to Academics Lead after 3 days past due date.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <div className="rounded-xl bg-[#F8FAFD] p-3">
              <p className="body-font text-xs font-semibold text-zinc-600">
                Action Plan Tracker
              </p>
              <div className="mt-2 divide-y divide-zinc-200/80 rounded-lg bg-white px-3">
                {[
                  "I-004 · Add double periods for S3 Physics (Owner: Science HoD)",
                  "I-007 · Weekly pacing review for S2 Maths (Owner: Maths HoD)",
                  "I-006 · Emergency moderation panel review (Owner: Exam Office)",
                ].map((item) => (
                  <p
                    key={item}
                    className="py-2.5 body-font text-xs text-zinc-600"
                  >
                    {item}
                  </p>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#F8FAFD] p-3">
              <p className="body-font text-xs font-semibold text-zinc-600">
                Impact Review
              </p>
              <div className="mt-2 space-y-2 rounded-lg bg-white p-3 body-font text-xs text-zinc-600">
                <div className="flex items-center justify-between">
                  <span>I-002 · Before -12% → After -5%</span>
                  <AcademicsStatusBadge tone="success">
                    Effective
                  </AcademicsStatusBadge>
                </div>
                <div className="flex items-center justify-between">
                  <span>I-003 · Overdue → Due Soon</span>
                  <AcademicsStatusBadge tone="warning">
                    Partial
                  </AcademicsStatusBadge>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 px-3 py-2">
            <Flag size={14} className="text-amber-700" />
            <AlertTriangle size={14} className="text-amber-700" />
            <CalendarClock size={14} className="text-amber-700" />
            <ShieldCheck size={14} className="text-emerald-700" />
            <p className="body-font text-xs text-amber-800">
              4 interventions need executive review before Friday close of term
              week.
            </p>
          </div>
        </section>
      ) : null}
    </div>
  );
}
