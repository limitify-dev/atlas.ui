import SketchTableCard from "@/components/admin/common/SketchTableCard";
import SketchPill from "@/components/admin/common/SketchPill";

const rows = [
  ["BK-401", "Algebra Essentials", "08 Feb 2026", "22 Feb 2026", <SketchPill tone="warn">Due soon</SketchPill>],
  ["BK-188", "World History", "29 Jan 2026", "12 Feb 2026", <SketchPill tone="bad">Overdue</SketchPill>],
  ["BK-244", "Physics in Motion", "11 Jan 2026", "25 Jan 2026", <SketchPill tone="good">Returned</SketchPill>],
] as const;

export default function StudentLibrarySketch() {
  return (
    <SketchTableCard
      title="Library"
      columns={["Book Id", "Title", "Borrowed", "Due", "Status"]}
      rows={rows.map((row) => [...row])}
      minWidth="680px"
    />
  );
}
