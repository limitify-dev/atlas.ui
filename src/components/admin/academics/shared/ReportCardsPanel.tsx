import { Clock3, FileDown, FileText } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";

const recentCards = [
  {
    student: "Amina Diallo",
    className: "Grade 8 Gold",
    term: "Term 2 2026",
    generatedAt: "14 May 2026, 08:22",
    status: "Ready",
  },
  {
    student: "Daniel Mwangi",
    className: "Grade 10 Blue",
    term: "Term 2 2026",
    generatedAt: "14 May 2026, 08:10",
    status: "Ready",
  },
  {
    student: "Zara Abdi",
    className: "Grade 12 Silver",
    term: "Term 2 2026",
    generatedAt: "14 May 2026, 07:59",
    status: "Queued",
  },
];

export default function ReportCardsPanel() {
  return (
    <div className="space-y-4">
      <SketchCard
        title="Report Cards (PDF)"
        className="border border-zinc-200/70 bg-white"
      >
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
            <p className="text-xs text-zinc-500">Generated Today</p>
            <p className="mt-1 text-xl font-bold text-[#1A1020]">42 PDFs</p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
            <p className="text-xs text-zinc-500">Queued</p>
            <p className="mt-1 text-xl font-bold text-[#1A1020]">7 jobs</p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
            <p className="text-xs text-zinc-500">Failed</p>
            <p className="mt-1 text-xl font-bold text-[#1A1020]">1 job</p>
          </div>
        </div>
      </SketchCard>

      <SketchCard
        title="Recent Report Card Jobs"
        className="border border-zinc-200/70 bg-white"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left">
            <thead>
              <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                <th className="px-2 py-2">Student</th>
                <th className="px-2 py-2">Class</th>
                <th className="px-2 py-2">Term</th>
                <th className="px-2 py-2">Generated</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {recentCards.map((job) => (
                <tr
                  key={`${job.student}-${job.generatedAt}`}
                  className="border-b border-zinc-100 text-sm text-zinc-700"
                >
                  <td className="px-2 py-3">{job.student}</td>
                  <td className="px-2 py-3">{job.className}</td>
                  <td className="px-2 py-3">{job.term}</td>
                  <td className="px-2 py-3">{job.generatedAt}</td>
                  <td className="px-2 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs">
                      {job.status === "Ready" ? (
                        <FileText size={12} />
                      ) : (
                        <Clock3 size={12} />
                      )}
                      {job.status}
                    </span>
                  </td>
                  <td className="px-2 py-3">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                    >
                      <FileDown size={12} />
                      Download PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SketchCard>
    </div>
  );
}
