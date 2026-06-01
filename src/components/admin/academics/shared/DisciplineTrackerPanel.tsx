import SketchCard from "@/components/admin/common/SketchCard";

const incidents = [
  {
    student: "Kevin Ouma",
    className: "Grade 9 Green",
    issue: "Repeated late arrival",
    severity: "Medium",
    status: "Parent informed",
  },
  {
    student: "Rania Hassan",
    className: "Grade 11 Pink",
    issue: "Class disruption",
    severity: "Low",
    status: "Counseling scheduled",
  },
  {
    student: "Victor Mugo",
    className: "Grade 12 Silver",
    issue: "Missed supervised prep",
    severity: "High",
    status: "Meeting pending",
  },
];

export default function DisciplineTrackerPanel() {
  return (
    <SketchCard
      title="Discipline Tracker"
      className="border border-zinc-200/70 bg-white"
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left">
          <thead>
            <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
              <th className="px-2 py-2">Student</th>
              <th className="px-2 py-2">Class</th>
              <th className="px-2 py-2">Issue</th>
              <th className="px-2 py-2">Severity</th>
              <th className="px-2 py-2">Follow-up</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((incident) => (
              <tr
                key={`${incident.student}-${incident.issue}`}
                className="border-b border-zinc-100 text-sm text-zinc-700"
              >
                <td className="px-2 py-3">{incident.student}</td>
                <td className="px-2 py-3">{incident.className}</td>
                <td className="px-2 py-3">{incident.issue}</td>
                <td className="px-2 py-3">{incident.severity}</td>
                <td className="px-2 py-3">{incident.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SketchCard>
  );
}
