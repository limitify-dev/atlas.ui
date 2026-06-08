'use client';

import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  FileText,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import AcademicsDataTable from "@/components/admin/academics/shared/AcademicsDataTable";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";
import type { AcademicsTableColumn } from "@/components/admin/academics/shared/types";
import SketchCard from "@/components/admin/common/SketchCard";
import { useAcademicsStats } from "@/hooks/useAcademicsStats";

type ReportCardJobRow = {
  classLevel: string;
  term: string;
  ready: string;
  queued: string;
  owner: string;
  status: "On Track" | "Watch";
};

type FollowUpRow = {
  student: string;
  classLevel: string;
  outstanding: string;
  dueDate: string;
  status: "Reminder Sent" | "Overdue" | "Promise To Pay";
};

const reportCardRows: ReportCardJobRow[] = [
  {
    classLevel: "Grade 8 Gold",
    term: "Term 2 2026",
    ready: "34",
    queued: "3",
    owner: "Exam Office",
    status: "On Track",
  },
  {
    classLevel: "Grade 9 Green",
    term: "Term 2 2026",
    ready: "29",
    queued: "6",
    owner: "HoD Academics",
    status: "Watch",
  },
  {
    classLevel: "Grade 10 Blue",
    term: "Term 2 2026",
    ready: "31",
    queued: "2",
    owner: "Exam Office",
    status: "On Track",
  },
];

const followUpRows: FollowUpRow[] = [
  {
    student: "Jason Black",
    classLevel: "Grade 11 Pink",
    outstanding: "$610",
    dueDate: "12 May 2026",
    status: "Overdue",
  },
  {
    student: "Amina Diallo",
    classLevel: "Grade 8 Gold",
    outstanding: "$320",
    dueDate: "18 May 2026",
    status: "Reminder Sent",
  },
  {
    student: "Victor Mugo",
    classLevel: "Grade 12 Silver",
    outstanding: "$430",
    dueDate: "20 May 2026",
    status: "Promise To Pay",
  },
];

const reportCardColumns: AcademicsTableColumn<ReportCardJobRow>[] = [
  { key: "classLevel", header: "Class", render: (row) => row.classLevel },
  {
    key: "term",
    header: "Term",
    className: "px-4 py-3 text-zinc-600",
    render: (row) => row.term,
  },
  {
    key: "ready",
    header: "Ready PDFs",
    className: "px-4 py-3 text-zinc-600",
    render: (row) => row.ready,
  },
  {
    key: "queued",
    header: "Queued",
    className: "px-4 py-3 text-zinc-600",
    render: (row) => row.queued,
  },
  {
    key: "owner",
    header: "Owner",
    className: "px-4 py-3 text-zinc-600",
    render: (row) => row.owner,
  },
  {
    key: "status",
    header: "Status",
    render: (row) => (
      <AcademicsStatusBadge tone={row.status === "On Track" ? "success" : "warning"}>
        {row.status}
      </AcademicsStatusBadge>
    ),
  },
];

const followUpColumns: AcademicsTableColumn<FollowUpRow>[] = [
  { key: "student", header: "Student", render: (row) => row.student },
  {
    key: "classLevel",
    header: "Class",
    className: "px-4 py-3 text-zinc-600",
    render: (row) => row.classLevel,
  },
  {
    key: "outstanding",
    header: "Outstanding",
    className: "px-4 py-3 text-zinc-600",
    render: (row) => row.outstanding,
  },
  {
    key: "dueDate",
    header: "Due",
    className: "px-4 py-3 text-zinc-600",
    render: (row) => row.dueDate,
  },
  {
    key: "status",
    header: "Follow-up",
    render: (row) => (
      <AcademicsStatusBadge
        tone={
          row.status === "Overdue"
            ? "danger"
            : row.status === "Promise To Pay"
              ? "warning"
              : "primary"
        }
      >
        {row.status}
      </AcademicsStatusBadge>
    ),
  },
];

export default function AcademicsDashboardSketch() {
  const { attendance, conduct, students, isLoading } = useAcademicsStats();

  const attendanceRate = attendance ? ((attendance.present / (attendance.markedCount || 1)) * 100).toFixed(1) : "0";

  const metrics = [
    {
      label: "Report Cards Ready",
      value: "94",
      note: "Term 2 PDF packets",
      Icon: FileText,
      iconBg: "#406AAF",
      iconFg: "#FFFFFF",
    },
    {
      label: "Attendance Today",
      value: isLoading ? "—" : `${attendanceRate}%`,
      note: "School-wide average",
      Icon: CalendarCheck,
      iconBg: "#D8F3E6",
      iconFg: "#166534",
    },
    {
      label: "Discipline Open Cases",
      value: isLoading ? "—" : conduct?.activeIncidents || "0",
      note: `${isLoading ? "—" : conduct?.totalWarnings || 0} warnings`,
      Icon: ShieldAlert,
      iconBg: "#FFE8BE",
      iconFg: "#8A4B00",
    },
    {
      label: "Outstanding Balance",
      value: "$14.2k",
      note: "Needs follow-up",
      Icon: Wallet,
      iconBg: "#F7DD7D",
      iconFg: "#1A1020",
    },
  ];

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Overview"
        subtitle="Operational view for report cards, attendance, discipline follow-up, and fee collection tracking."
        breadcrumbs={["Academics", "Overview"]}
      />

      <section className="overflow-hidden rounded-3xl bg-linear-to-b from-white to-[#F7FAFF]">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((item, idx) => (
            <div
              key={item.label}
              className={[
                "p-4 sm:p-5",
                idx < 2 ? "sm:border-b sm:border-zinc-200/80 xl:border-b-0" : "",
                idx < 3 ? "xl:border-r xl:border-zinc-200/80" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <p className="body-font text-sm text-zinc-500">{item.label}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div>
                  <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
                    {item.value}
                  </p>
                  <p className="body-font mt-1 text-xs text-zinc-400">{item.note}</p>
                </div>
                <div
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full"
                  style={{ backgroundColor: item.iconBg, color: item.iconFg }}
                >
                  <item.Icon size={18} strokeWidth={2.1} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <SketchCard title="Report Card PDF Progress" className="h-full">
          <AcademicsDataTable<ReportCardJobRow>
            columns={reportCardColumns}
            rows={reportCardRows}
            rowKey={(row) => `${row.classLevel}-${row.term}`}
          />
        </SketchCard>
        <SketchCard title="Attendance Snapshot" className="h-full">
          <div className="space-y-3">
            {[
              {
                label: "Present",
                value: isLoading ? "—" : `${attendance ? ((attendance.present / (attendance.markedCount || 1)) * 100).toFixed(0) : "0"}%`,
                tone: "text-emerald-700",
              },
              {
                label: "Late",
                value: isLoading ? "—" : `${attendance ? ((attendance.late / (attendance.markedCount || 1)) * 100).toFixed(0) : "0"}%`,
                tone: "text-amber-700",
              },
              {
                label: "Absent",
                value: isLoading ? "—" : `${attendance ? ((attendance.absent / (attendance.markedCount || 1)) * 100).toFixed(0) : "0"}%`,
                tone: "text-rose-700",
              },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <p className="text-xs uppercase tracking-wide text-zinc-500">{item.label}</p>
                <p className={`mt-1 text-lg font-semibold ${item.tone}`}>{item.value}</p>
              </div>
            ))}
          </div>
        </SketchCard>
      </section>

      <section className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
        <SketchCard title="Discipline Queue" className="h-full">
          <div className="space-y-3">
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <AlertTriangle size={16} className="mt-0.5 text-amber-700" />
              <div>
                <p className="text-sm font-semibold text-amber-800">
                  {isLoading ? "—" : `${conduct?.activeIncidents || 0} active cases`}
                </p>
                <p className="text-xs text-amber-700">Pending resolution.</p>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <CheckCircle2 size={16} className="mt-0.5 text-emerald-700" />
              <div>
                <p className="text-sm font-semibold text-emerald-800">
                  {isLoading ? "—" : `${conduct?.resolvedIncidents || 0} cases resolved`}
                </p>
                <p className="text-xs text-emerald-700">Follow-up completed.</p>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
              <Clock3 size={16} className="mt-0.5 text-zinc-700" />
              <div>
                <p className="text-sm font-semibold text-zinc-800">
                  {isLoading ? "—" : `${conduct?.totalWarnings || 0} warnings issued`}
                </p>
                <p className="text-xs text-zinc-600">This period.</p>
              </div>
            </div>
          </div>
        </SketchCard>

        <SketchCard
          title="Fee Follow-up And Outstanding Balances"
          className="h-full"
        >
          <AcademicsDataTable<FollowUpRow>
            columns={followUpColumns}
            rows={followUpRows}
            rowKey={(row) => `${row.student}-${row.dueDate}`}
          />
        </SketchCard>
      </section>
    </div>
  );
}
