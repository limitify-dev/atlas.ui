import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Mail,
  MessageSquareText,
  Wallet,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";

const balances = [
  {
    student: "Amina Diallo",
    className: "Grade 8 Gold",
    outstanding: "$320",
    due: "18 May 2026",
    status: "Reminder sent",
  },
  {
    student: "Jason Black",
    className: "Grade 11 Pink",
    outstanding: "$610",
    due: "12 May 2026",
    status: "Overdue",
  },
  {
    student: "Zara Abdi",
    className: "Grade 12 Silver",
    outstanding: "$210",
    due: "21 May 2026",
    status: "Pending",
  },
  {
    student: "Victor Mugo",
    className: "Grade 12 Silver",
    outstanding: "$430",
    due: "20 May 2026",
    status: "Promise to pay",
  },
];

const reminders = [
  {
    channel: "SMS",
    sent: 34,
    delivered: 31,
    response: "12 replied",
    Icon: MessageSquareText,
  },
  {
    channel: "Email",
    sent: 49,
    delivered: 48,
    response: "18 replied",
    Icon: Mail,
  },
  {
    channel: "Call tasks",
    sent: 9,
    delivered: 9,
    response: "5 completed",
    Icon: PhoneIcon,
  },
];

function PhoneIcon(props: { size?: number; className?: string }) {
  return (
    <svg
      width={props.size ?? 14}
      height={props.size ?? 14}
      viewBox="0 0 24 24"
      fill="none"
      className={props.className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M22 16.92V20a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.86 19.86 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3.09a2 2 0 0 1 2 1.72c.12.9.34 1.78.65 2.63a2 2 0 0 1-.45 2.11L8.1 9.91a16 16 0 0 0 6 6l1.45-1.3a2 2 0 0 1 2.11-.45c.85.31 1.73.53 2.63.65A2 2 0 0 1 22 16.92Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function FinancePage() {
  return (
    <div className="space-y-5 p-4">
      <AcademicsSectionHeader
        title="Finance"
        subtitle="Track outstanding balances and run fee-reminder follow-up with clear collection workflows."
        breadcrumbs={["Finance", "Overview"]}
      />

      <section className="overflow-hidden rounded-3xl bg-linear-to-b from-white to-[#F7FAFF]">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Outstanding Total",
              value: "$14,200",
              note: "Across active learners",
              icon: Wallet,
              iconBg: "#406AAF",
              iconFg: "#FFFFFF",
            },
            {
              label: "Overdue Accounts",
              value: "26",
              note: "Need immediate action",
              icon: AlertTriangle,
              iconBg: "#FFE8BE",
              iconFg: "#8A4B00",
            },
            {
              label: "Reminder Delivery",
              value: "95%",
              note: "SMS + Email this week",
              icon: CheckCircle2,
              iconBg: "#D8F3E6",
              iconFg: "#166534",
            },
            {
              label: "Promise To Pay",
              value: "12",
              note: "Pending verification",
              icon: Clock3,
              iconBg: "#F7DD7D",
              iconFg: "#1A1020",
            },
          ].map((item, idx) => (
            <div
              key={item.label}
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
              <p className="body-font text-sm text-zinc-500">{item.label}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div>
                  <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
                    {item.value}
                  </p>
                  <p className="body-font mt-1 text-xs text-zinc-400">
                    {item.note}
                  </p>
                </div>
                <div
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full"
                  style={{ backgroundColor: item.iconBg, color: item.iconFg }}
                >
                  <item.icon size={18} strokeWidth={2.1} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <SketchCard
          title="Outstanding Payments"
          className="border border-zinc-200/70 bg-white"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-175 text-left">
              <thead>
                <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                  <th className="px-2 py-2">Student</th>
                  <th className="px-2 py-2">Class</th>
                  <th className="px-2 py-2">Outstanding</th>
                  <th className="px-2 py-2">Due Date</th>
                  <th className="px-2 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {balances.map((item) => (
                  <tr
                    key={`${item.student}-${item.due}`}
                    className="border-b border-zinc-100 text-sm text-zinc-700"
                  >
                    <td className="px-2 py-3">{item.student}</td>
                    <td className="px-2 py-3">{item.className}</td>
                    <td className="px-2 py-3 font-semibold text-[#1A1020]">
                      {item.outstanding}
                    </td>
                    <td className="px-2 py-3">{item.due}</td>
                    <td className="px-2 py-3">{item.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SketchCard>

        <SketchCard title="Follow-up Queue" className="h-full">
          <div className="space-y-3">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-sm font-semibold text-amber-800">
                9 accounts cross 30 days overdue
              </p>
              <p className="mt-1 text-xs text-amber-700">
                Escalate to calls and assign officers.
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
              <p className="text-sm font-semibold text-zinc-800">
                12 promise-to-pay awaiting verification
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                Confirm posted payments before due date rollover.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-sm font-semibold text-emerald-800">
                6 balances fully cleared today
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                Auto-close reminders and notify parents.
              </p>
            </div>
          </div>
        </SketchCard>
      </section>

      <SketchCard
        title="Fee Reminder Follow-up"
        className="border border-zinc-200/70 bg-white"
      >
        <div className="grid gap-3 md:grid-cols-3">
          {reminders.map((item) => (
            <div
              key={item.channel}
              className="rounded-xl border border-zinc-200 bg-zinc-50 p-3"
            >
              <div className="flex items-center gap-2 text-zinc-700">
                <item.Icon size={14} />
                <p className="text-xs uppercase tracking-wide text-zinc-500">
                  {item.channel}
                </p>
              </div>
              <p className="mt-1 text-lg font-bold text-[#1A1020]">
                {item.sent} sent
              </p>
              <p className="text-sm text-zinc-600">
                {item.delivered} delivered
              </p>
              <p className="text-sm text-zinc-600">{item.response}</p>
            </div>
          ))}
        </div>
      </SketchCard>
    </div>
  );
}
