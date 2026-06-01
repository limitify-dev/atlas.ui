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
];

export default function FinanceOutstandingPage() {
  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Outstanding Payments"
        subtitle="Track unpaid balances and due dates to keep fee collection on schedule."
        breadcrumbs={["Finance", "Outstanding Payments"]}
      />

      <SketchCard
        title="Student Balances"
        className="border border-zinc-200/70 bg-white"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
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
    </div>
  );
}
