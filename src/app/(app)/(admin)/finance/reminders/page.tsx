import { Mail, MessageSquareText } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";

const reminders = [
  { channel: "SMS", sent: 34, delivered: 31, response: "12 replied" },
  { channel: "Email", sent: 49, delivered: 48, response: "18 replied" },
  { channel: "Call tasks", sent: 9, delivered: 9, response: "5 completed" },
];

export default function FinanceRemindersPage() {
  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Fee Reminders"
        subtitle="Measure reminder effectiveness across channels to improve collection outcomes."
        breadcrumbs={["Finance", "Fee Reminders"]}
      />

      <SketchCard
        title="Reminder Performance"
        className="border border-zinc-200/70 bg-white"
      >
        <div className="grid gap-3 md:grid-cols-3">
          {reminders.map((item) => (
            <div
              key={item.channel}
              className="rounded-xl border border-zinc-200 bg-zinc-50 p-3"
            >
              <div className="flex items-center gap-2 text-zinc-700">
                {item.channel === "SMS" ? (
                  <MessageSquareText size={14} />
                ) : (
                  <Mail size={14} />
                )}
                <p className="text-xs uppercase tracking-wide text-zinc-500">
                  {item.channel}
                </p>
              </div>
              <p className="mt-1 text-lg font-bold text-[#1A1020]">
                {item.sent} sent
              </p>
              <p className="text-sm text-zinc-600">{item.delivered} delivered</p>
              <p className="text-sm text-zinc-600">{item.response}</p>
            </div>
          ))}
        </div>
      </SketchCard>
    </div>
  );
}
