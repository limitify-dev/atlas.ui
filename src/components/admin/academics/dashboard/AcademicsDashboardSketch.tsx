import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  FlaskConical,
  GraduationCap,
  ShieldCheck,
  Users,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsDataTable from "@/components/admin/academics/shared/AcademicsDataTable";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";
import type { AcademicsTableColumn } from "@/components/admin/academics/shared/types";

type ClassPulseRow = {
  classLevel: string;
  coverage: string;
  assessmentReadiness: string;
  avgScore: string;
  status: "On Track" | "Watch" | "At Risk";
  note: string;
};

type ModerationRow = {
  item: string;
  classLevel: string;
  owner: string;
  due: string;
  status: "Approved" | "Pending" | "Needs edits";
};

const classPulseRows: ClassPulseRow[] = [
  {
    classLevel: "S1",
    coverage: "78%",
    assessmentReadiness: "85%",
    avgScore: "72.4%",
    status: "On Track",
    note: "Stable pacing and acceptable pass-band.",
  },
  {
    classLevel: "S2",
    coverage: "70%",
    assessmentReadiness: "66%",
    avgScore: "67.8%",
    status: "Watch",
    note: "Practical evidence backlog in science.",
  },
  {
    classLevel: "S5 MCE",
    coverage: "62%",
    assessmentReadiness: "58%",
    avgScore: "64.2%",
    status: "At Risk",
    note: "Summative prep below term benchmark.",
  },
  {
    classLevel: "P4",
    coverage: "81%",
    assessmentReadiness: "83%",
    avgScore: "76.1%",
    status: "On Track",
    note: "Strong progression and consistency.",
  },
];

const moderationRows: ModerationRow[] = [
  {
    item: "S5 Economics CAT Blueprint",
    classLevel: "S5 MCE",
    owner: "Exam Office",
    due: "Jun 04, 2026",
    status: "Pending",
  },
  {
    item: "S2 Integrated Science Practical Rubric",
    classLevel: "S2",
    owner: "Science HoD",
    due: "Jun 03, 2026",
    status: "Needs edits",
  },
  {
    item: "P4 English Interim Assessment Pack",
    classLevel: "P4",
    owner: "Languages HoD",
    due: "Jun 07, 2026",
    status: "Approved",
  },
  {
    item: "S1 Mathematics Weekly Test Pack",
    classLevel: "S1",
    owner: "Maths HoD",
    due: "Jun 05, 2026",
    status: "Pending",
  },
];

const classPulseColumns: AcademicsTableColumn<ClassPulseRow>[] = [
  { key: "classLevel", header: "Class", render: (row) => row.classLevel },
  {
    key: "coverage",
    header: "Coverage",
    className: "px-4 py-3 text-zinc-600",
    render: (row) => row.coverage,
  },
  {
    key: "assessmentReadiness",
    header: "Assessment Ready",
    className: "px-4 py-3 text-zinc-600",
    render: (row) => row.assessmentReadiness,
  },
  {
    key: "avgScore",
    header: "Avg Score",
    className: "px-4 py-3 text-zinc-600",
    render: (row) => row.avgScore,
  },
  {
    key: "status",
    header: "Health",
    render: (row) => (
      <AcademicsStatusBadge
        tone={
          row.status === "On Track"
            ? "success"
            : row.status === "Watch"
              ? "warning"
              : "danger"
        }
      >
        {row.status}
      </AcademicsStatusBadge>
    ),
  },
  {
    key: "note",
    header: "Insight",
    className: "px-4 py-3 text-zinc-500",
    render: (row) => row.note,
  },
];

const moderationColumns: AcademicsTableColumn<ModerationRow>[] = [
  { key: "item", header: "Moderation Item", render: (row) => row.item },
  {
    key: "classLevel",
    header: "Class",
    className: "px-4 py-3 text-zinc-600",
    render: (row) => row.classLevel,
  },
  {
    key: "owner",
    header: "Owner",
    className: "px-4 py-3 text-zinc-600",
    render: (row) => row.owner,
  },
  {
    key: "due",
    header: "Due",
    className: "px-4 py-3 text-zinc-600",
    render: (row) => row.due,
  },
  {
    key: "status",
    header: "Status",
    render: (row) => (
      <AcademicsStatusBadge
        tone={
          row.status === "Approved"
            ? "success"
            : row.status === "Needs edits"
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
  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Overview"
        subtitle="First-glance academic pulse for delivery, assessment readiness, moderation quality, and intervention priorities."
        breadcrumbs={["Academics", "Dashboard"]}
      />

      <section className="overflow-hidden rounded-3xl bg-linear-to-b from-white to-[#F7FAFF]">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Curriculum Coverage",
            value: "76%",
            note: "Target by now: 80%",
            Icon: GraduationCap,
            iconBg: "#406AAF",
            iconFg: "#FFFFFF",
          },
          {
            label: "Assessment Readiness",
            value: "68%",
            note: "5 packs pending moderation",
            Icon: ClipboardList,
            iconBg: "#F7DD7D",
            iconFg: "#1A1020",
          },
          {
            label: "Moderation Throughput",
            value: "27",
            note: "Approved this term",
            Icon: ShieldCheck,
            iconBg: "#D8F3E6",
            iconFg: "#166534",
          },
          {
            label: "Learners At Risk",
            value: "39",
            note: "Across 6 classes",
            Icon: CircleAlert,
            iconBg: "#FFE8BE",
            iconFg: "#8A4B00",
          },
        ].map((item, idx) => (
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
        <div className="space-y-4">
          <SketchCard
            title="Class Delivery Pulse"
            className="border border-zinc-200/70 bg-white"
          >
            <AcademicsDataTable
              rows={classPulseRows}
              columns={classPulseColumns}
              minWidth="920px"
              rowKey={(row) => row.classLevel}
            />
          </SketchCard>

          <SketchCard
            title="Moderation & Assessment Queue"
            className="border border-zinc-200/70 bg-white"
          >
            <AcademicsDataTable
              rows={moderationRows}
              columns={moderationColumns}
              minWidth="860px"
              rowKey={(row) => row.item}
            />
          </SketchCard>
        </div>

        <div className="space-y-4">
          <SketchCard
            title="Next 7 Days"
            className="border border-zinc-200/70 bg-white"
          >
            <div className="space-y-2.5 body-font text-xs text-zinc-600">
              {[
                "S5 Summative blueprint submission - Jun 4",
                "S2 Science practical evidence upload - Jun 5",
                "Mid-term report freeze - Jun 6",
                "Class teacher academic review notes - Jun 7",
              ].map((item) => (
                <p key={item} className="rounded-lg bg-zinc-50 px-3 py-2.5">
                  {item}
                </p>
              ))}
            </div>
          </SketchCard>

          <SketchCard
            title="Teaching Capacity"
            className="border border-zinc-200/70 bg-white"
          >
            <div className="space-y-3">
              {[
                { label: "Teachers in full load band", value: 72 },
                { label: "Teachers overloaded", value: 18 },
                { label: "Unassigned blocks resolved", value: 64 },
              ].map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between body-font text-xs">
                    <span className="text-zinc-500">{item.label}</span>
                    <span className="font-semibold text-[#1A1020]">
                      {item.value}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-100">
                    <div
                      className="h-2 rounded-full bg-[#406AAF]"
                      style={{ width: `${item.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </SketchCard>

          <SketchCard
            title="Action Queue"
            className="border border-zinc-200/70 bg-white"
          >
            <div className="space-y-2.5 body-font text-xs text-zinc-600">
              <div className="flex items-start gap-2">
                <AlertTriangle size={14} className="mt-px text-amber-500" />
                <p>
                  S5 MCE assessment readiness below 60%. Trigger intervention
                  plan.
                </p>
              </div>
              <div className="flex items-start gap-2">
                <FlaskConical size={14} className="mt-px text-[#427AB5]" />
                <p>
                  S2 practical moderation backlog should close before Jun 5.
                </p>
              </div>
              <div className="flex items-start gap-2">
                <Users size={14} className="mt-px text-[#406AAF]" />
                <p>
                  4 class-level report cards missing class teacher comments.
                </p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 size={14} className="mt-px text-emerald-500" />
                <p>12 approval items were resolved in the last 7 days.</p>
              </div>
              <div className="flex items-start gap-2">
                <CalendarClock size={14} className="mt-px text-indigo-500" />
                <p>Mid-term analytics publication scheduled for Jun 8.</p>
              </div>
            </div>
          </SketchCard>
        </div>
      </section>
    </div>
  );
}
