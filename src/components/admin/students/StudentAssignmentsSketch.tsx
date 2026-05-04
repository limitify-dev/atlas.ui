import SketchTableCard from "@/components/admin/common/SketchTableCard";
import SketchPill from "@/components/admin/common/SketchPill";

const rows = [
  ["ASS-102", "Mathematics", "Algebra Worksheet", "24 Feb 2026", <SketchPill tone="good">Submitted</SketchPill>, "18 / 20"],
  ["ASS-097", "English", "Essay: Climate", "18 Feb 2026", <SketchPill tone="warn">Pending</SketchPill>, "-"],
  ["ASS-090", "Physics", "Motion Lab", "12 Feb 2026", <SketchPill tone="good">Submitted</SketchPill>, "16 / 20"],
] as const;

export default function StudentAssignmentsSketch() {
  return (
    <SketchTableCard
      title="Assignments"
      columns={["Id", "Subject", "Title", "Due Date", "Status", "Score"]}
      rows={rows.map((row) => [...row])}
    />
  );
}
