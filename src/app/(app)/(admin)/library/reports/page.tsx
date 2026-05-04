"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  Download,
  FileDown,
  FileSpreadsheet,
  TrendingUp,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";

type JobStatus = "Ready" | "Running" | "Queued";

type ReportJob = {
  id: string;
  name: string;
  format: "PDF" | "XLSX" | "CSV";
  scope: string;
  status: JobStatus;
};

const reportJobs: ReportJob[] = [
  {
    id: "RPT-001",
    name: "Circulation Trend Report",
    format: "PDF",
    scope: "Whole School",
    status: "Ready",
  },
  {
    id: "RPT-002",
    name: "CBC Resource Coverage Report",
    format: "XLSX",
    scope: "Curriculum Alignment",
    status: "Running",
  },
  {
    id: "RPT-003",
    name: "Overdue Recovery Performance",
    format: "CSV",
    scope: "Circulation",
    status: "Queued",
  },
  {
    id: "RPT-004",
    name: "Textbook per Student Ratio",
    format: "PDF",
    scope: "REB Compliance",
    status: "Ready",
  },
];

const utilizationByClass = [
  { classLevel: "P4", issues: 212, returnRate: 94, utilization: 82 },
  { classLevel: "S1", issues: 248, returnRate: 89, utilization: 86 },
  { classLevel: "S2", issues: 221, returnRate: 84, utilization: 79 },
  { classLevel: "S5 MCE", issues: 173, returnRate: 80, utilization: 73 },
];

function statusTone(status: JobStatus) {
  if (status === "Ready") return "success" as const;
  if (status === "Running") return "primary" as const;
  return "warning" as const;
}

export default function LibraryReportsPage() {
  const [termFilter, setTermFilter] = useState("Term 2, 2026");
  const [sectionFilter, setSectionFilter] = useState<
    "All" | "Primary" | "Secondary"
  >("All");
  const [reportScopeFilter, setReportScopeFilter] = useState<
    "All" | "Compliance" | "Circulation"
  >("All");
  const [selectedClass, setSelectedClass] = useState<"All" | string>("All");

  const topUtilization = useMemo(() => {
    const sorted = [...utilizationByClass].sort(
      (a, b) => b.utilization - a.utilization,
    );
    return sorted[0];
  }, []);

  const classOptions = useMemo(
    () => ["All", ...utilizationByClass.map((r) => r.classLevel)],
    [],
  );

  const filteredUtilization = useMemo(() => {
    return utilizationByClass.filter((row) => {
      const isPrimary = row.classLevel.startsWith("P");
      const isSecondary = row.classLevel.startsWith("S");
      const matchSection =
        sectionFilter === "All" ||
        (sectionFilter === "Primary" && isPrimary) ||
        (sectionFilter === "Secondary" && isSecondary);
      const matchClass =
        selectedClass === "All" || row.classLevel === selectedClass;
      return matchSection && matchClass;
    });
  }, [sectionFilter, selectedClass]);

  const filteredJobs = useMemo(() => {
    return reportJobs.filter((job) => {
      if (reportScopeFilter === "All") return true;
      if (reportScopeFilter === "Compliance") {
        return job.scope.includes("REB") || job.scope.includes("Curriculum");
      }
      return job.scope.includes("Circulation");
    });
  }, [reportScopeFilter]);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">
            Reports & Analytics
          </h1>
          <p className="mt-1.5 body-font text-sm text-zinc-500">
            Monitor circulation performance, utilization, and compliance exports
            for leadership and REB reporting.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-700 shadow-sm hover:bg-zinc-50">
            <FileDown size={12} /> Schedule Report
          </button>
          <button className="inline-flex items-center gap-1 rounded-lg bg-[#406AAF] px-3 py-2 body-font text-xs font-semibold text-white hover:bg-[#2f578f]">
            <Download size={12} /> Export Bundle
          </button>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Reports Generated", value: "38", note: "This month" },
          {
            label: "Compliance Exports",
            value: "12",
            note: "REB-ready packets",
          },
          {
            label: "Avg Return Rate",
            value: "87%",
            note: "Across all classes",
          },
          {
            label: "Top Utilization",
            value: `${topUtilization.classLevel}`,
            note: `${topUtilization.utilization}% usage`,
          },
        ].map((item) => (
          <SketchCard key={item.label} className=" bg-white p-4">
            <p className="body-font text-[11px] uppercase tracking-wide text-zinc-400">
              {item.label}
            </p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
              {item.value}
            </p>
            <p className="body-font mt-1 text-xs text-zinc-500">{item.note}</p>
          </SketchCard>
        ))}
      </section>

      <section className="rounded-xl border border-zinc-200/70 bg-[#F8FAFD] p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="body-font text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
            Report Filters
          </p>
          <button
            type="button"
            onClick={() => {
              setTermFilter("Term 2, 2026");
              setSectionFilter("All");
              setReportScopeFilter("All");
              setSelectedClass("All");
            }}
            className="body-font text-[11px] font-semibold text-[#406AAF] hover:text-[#2f578f]"
          >
            Clear Filters
          </button>
        </div>
        <div className="grid gap-2 md:grid-cols-[1fr_1fr_1fr_1fr_auto]">
          <label className="space-y-1">
            <select
              value={termFilter}
              onChange={(e) => setTermFilter(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 shadow-sm"
            >
              <option>Term 1, 2026</option>
              <option>Term 2, 2026</option>
              <option>Term 3, 2026</option>
            </select>
          </label>
          <label className="space-y-1">
            <select
              value={sectionFilter}
              onChange={(e) =>
                setSectionFilter(
                  e.target.value as "All" | "Primary" | "Secondary",
                )
              }
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 shadow-sm"
            >
              <option value="All">All Sections</option>
              <option value="Primary">Primary</option>
              <option value="Secondary">Secondary</option>
            </select>
          </label>
          <label className="space-y-1">
            <select
              value={reportScopeFilter}
              onChange={(e) =>
                setReportScopeFilter(
                  e.target.value as "All" | "Compliance" | "Circulation",
                )
              }
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 shadow-sm"
            >
              <option value="All">All Scopes</option>
              <option value="Compliance">Compliance</option>
              <option value="Circulation">Circulation</option>
            </select>
          </label>
          <label className="space-y-1">
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 shadow-sm"
            >
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c === "All" ? "All Classes" : c}
                </option>
              ))}
            </select>
          </label>
          <button className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-700 shadow-sm hover:bg-zinc-50">
            <FileSpreadsheet size={12} /> Export XLSX
          </button>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-0">
            <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
              <div>
                <h2 className="atlas-font text-sm font-black text-[#1A1020]">
                  Utilization by Class
                </h2>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  Borrowing volume, returns, and usage depth.
                </p>
              </div>
              <span className="rounded-full bg-[#EEF4FB] px-2 py-1 body-font text-[11px] font-semibold text-[#406AAF]">
                {filteredUtilization.length} classes
              </span>
            </div>

            <div className="space-y-2 p-4">
              {filteredUtilization
                .slice()
                .sort((a, b) => b.utilization - a.utilization)
                .map((row, idx) => (
                  <div
                    key={row.classLevel}
                    className="rounded-lg border border-zinc-100 bg-zinc-50/70 px-3 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white body-font text-[10px] font-semibold text-zinc-500">
                          {idx + 1}
                        </span>
                        <p className="body-font text-xs font-semibold text-[#1A1020]">
                          {row.classLevel}
                        </p>
                      </div>
                      <span className="body-font text-xs text-zinc-500">
                        {row.issues} issues
                      </span>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-2 flex-1 rounded-full bg-zinc-200">
                        <div
                          className="h-2 rounded-full bg-[#406AAF]"
                          style={{ width: `${row.utilization}%` }}
                        />
                      </div>
                      <span className="body-font text-xs font-semibold text-[#1A1020]">
                        {row.utilization}%
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between body-font text-[11px] text-zinc-500">
                      <span>Return rate: {row.returnRate}%</span>
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <TrendingUp size={11} /> Stable
                      </span>
                    </div>
                  </div>
                ))}
              {filteredUtilization.length === 0 ? (
                <p className="rounded-lg border border-zinc-100 bg-zinc-50 px-3 py-8 text-center body-font text-xs text-zinc-400">
                  No utilization rows for this filter set.
                </p>
              ) : null}
            </div>
          </SketchCard>

          <SketchCard
            title="Report Job Queue"
            className="rounded-xl border border-zinc-200/70 bg-white"
          >
            <div className="space-y-2">
              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="body-font text-xs font-semibold text-[#1A1020]">
                      {job.name}
                    </p>
                    <span className="rounded-md bg-white px-1.5 py-0.5 body-font text-[10px] text-zinc-500 border border-zinc-200">
                      {job.format}
                    </span>
                  </div>
                  <p className="mt-1 body-font text-[11px] text-zinc-500">
                    {job.scope}
                  </p>
                  <AcademicsStatusBadge
                    tone={statusTone(job.status)}
                    className="mt-2 px-2 py-0.75 text-[10px]"
                  >
                    {job.status}
                  </AcademicsStatusBadge>
                </div>
              ))}
              {filteredJobs.length === 0 ? (
                <p className="rounded-lg bg-zinc-50 px-3 py-2.5 body-font text-xs text-zinc-500">
                  No report jobs in this scope.
                </p>
              ) : null}
            </div>
          </SketchCard>
        </div>

        <div className="space-y-4">
          <SketchCard
            title="Compliance Snapshot"
            className="rounded-xl border border-zinc-200/70 bg-white"
          >
            <div className="space-y-2.5 body-font text-xs text-zinc-600">
              <p className="rounded-lg bg-zinc-50 px-3 py-2.5">
                Textbook-to-student ratio (core): 1:1.4
              </p>
              <p className="rounded-lg bg-zinc-50 px-3 py-2.5">
                CBC-tagged resource coverage: 74%
              </p>
              <p className="rounded-lg bg-zinc-50 px-3 py-2.5">
                Pending REB evidence packs: 3
              </p>
              <p className="rounded-lg bg-zinc-50 px-3 py-2.5">
                Last export package generated: 2026-05-31
              </p>
            </div>
          </SketchCard>

          <SketchCard
            title="Top Insights"
            className="rounded-xl border border-zinc-200/70 bg-white"
          >
            <div className="space-y-2.5 body-font text-xs text-zinc-600">
              <div className="flex items-start gap-2">
                <BarChart3 size={14} className="mt-px text-[#406AAF]" />
                <p>Upper secondary usage dropped 6% during assessment week.</p>
              </div>
              <div className="flex items-start gap-2">
                <BarChart3 size={14} className="mt-px text-emerald-600" />
                <p>P4 reading circulation increased by 11% this term.</p>
              </div>
            </div>
          </SketchCard>
        </div>
      </section>
    </div>
  );
}
