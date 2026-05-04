import {
  AlertTriangle,
  BookCopy,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  ShieldAlert,
  Repeat,
  Users,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";

const todayActions = [
  "34 books due back today",
  "12 overdue reminders to send",
  "8 class hold requests pending pickup",
  "2 damaged items pending repair log",
];

const curriculumCoverage = [
  { subject: "Mathematics", tagged: 84, target: 90 },
  { subject: "Languages", tagged: 78, target: 90 },
  { subject: "Sciences", tagged: 73, target: 85 },
  { subject: "Humanities", tagged: 69, target: 80 },
];

const circulationWindows = [
  { label: "Due Today", value: 34, tone: "text-amber-700" },
  { label: "Overdue 1-7 Days", value: 23, tone: "text-orange-700" },
  { label: "Overdue 8-14 Days", value: 11, tone: "text-rose-700" },
  { label: "Overdue 15+ Days", value: 7, tone: "text-rose-800" },
];

const quickAlerts = [
  {
    icon: CircleAlert,
    tone: "text-rose-600",
    text: "S2 Science class set has only 11/38 copies available.",
  },
  {
    icon: AlertTriangle,
    tone: "text-amber-600",
    text: "18 items crossed 14+ days overdue threshold.",
  },
  {
    icon: CheckCircle2,
    tone: "text-emerald-600",
    text: "REB textbook intake batch #T2-04 fully cataloged.",
  },
];

export default function LibraryDashboardPage() {
  return (
    <div className="space-y-5">
      <section>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">
          Overview
        </h1>
        <p className="mt-2 body-font text-sm text-zinc-500">
          First-glance library operations for circulation health, missing-book
          risk, member demand, and compliance readiness.
        </p>
      </section>

      <section className="overflow-hidden rounded-3xl bg-linear-to-b from-white to-[#F7FAFF]">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Catalog Items",
              value: "8,426",
              note: "Books + non-book resources",
              icon: BookCopy,
              iconBg: "#406AAF",
              iconFg: "#FFFFFF",
            },
            {
              label: "Issued Today",
              value: "127",
              note: "32 returns processed",
              icon: Repeat,
              iconBg: "#F7DD7D",
              iconFg: "#1A1020",
            },
            {
              label: "Active Borrowers",
              value: "196",
              note: "Students + teachers this week",
              icon: Users,
              iconBg: "#D8F3E6",
              iconFg: "#166534",
            },
            {
              label: "Missing-Book Cases",
              value: "18",
              note: "Awaiting intervention",
              icon: ShieldAlert,
              iconBg: "#FFE8E8",
              iconFg: "#B42318",
            },
          ].map((card, idx) => (
            <div
              key={card.label}
              className={[
                "p-4 sm:p-5",
                idx < 2
                  ? "sm:border-b sm:border-zinc-200/80 xl:border-b-0"
                  : "",
                idx < 3 ? "xl:border-r xl:border-zinc-200/80" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <p className="body-font text-sm text-zinc-500">{card.label}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div>
                  <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
                    {card.value}
                  </p>
                  <p className="body-font mt-1 text-xs text-zinc-400">
                    {card.note}
                  </p>
                </div>
                <div
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full"
                  style={{ backgroundColor: card.iconBg, color: card.iconFg }}
                >
                  <card.icon size={18} strokeWidth={2.1} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
        <SketchCard
          title="Circulation Risk Windows"
          className="border border-zinc-200/70 bg-white"
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {circulationWindows.map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-zinc-100 bg-zinc-50 px-3 py-2.5"
              >
                <p className="body-font text-[11px] text-zinc-500">{item.label}</p>
                <p className={`atlas-font mt-1 text-xl font-black ${item.tone}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </SketchCard>

        <SketchCard
          title="Curriculum Support Coverage"
          className="border border-zinc-200/70 bg-white"
        >
          <div className="space-y-3.5">
            {curriculumCoverage.map((item) => (
              <div key={item.subject} className="space-y-1.5">
                <div className="flex items-center justify-between body-font text-xs">
                  <span className="text-zinc-500">{item.subject}</span>
                  <span className="font-semibold text-[#1A1020]">
                    {item.tagged}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-zinc-100">
                  <div
                    className="h-2 rounded-full bg-[#406AAF]"
                    style={{ width: `${item.tagged}%` }}
                  />
                </div>
                <p className="body-font text-[11px] text-zinc-400">
                  Target: {item.target}%
                </p>
              </div>
            ))}
          </div>
        </SketchCard>
        </div>

        <div className="space-y-4">
          <SketchCard
            title="Today's Action Queue"
            className="border border-zinc-200/70 bg-white"
          >
            <div className="space-y-2.5 body-font text-xs text-zinc-600">
              {todayActions.map((item) => (
                <p key={item} className="rounded-lg bg-zinc-50 px-3 py-2.5">
                  {item}
                </p>
              ))}
            </div>
          </SketchCard>

          <SketchCard
            title="Alerts & Signals"
            className="border border-zinc-200/70 bg-white"
          >
            <div className="space-y-2.5 body-font text-xs text-zinc-600">
              {quickAlerts.map((item) => (
                <div key={item.text} className="flex items-start gap-2">
                  <item.icon size={14} className={`mt-px ${item.tone}`} />
                  <p>{item.text}</p>
                </div>
              ))}
            </div>
          </SketchCard>

        </div>
      </section>
    </div>
  );
}
