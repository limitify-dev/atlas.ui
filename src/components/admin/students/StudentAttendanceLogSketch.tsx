import SketchTableCard from "@/components/admin/common/SketchTableCard";
import SketchPill from "@/components/admin/common/SketchPill";

const rows = [
  ["20 Feb 2026", "08:03 - 15:28", <SketchPill tone="good">Present</SketchPill>, "On time"],
  ["19 Feb 2026", "08:21 - 15:11", <SketchPill tone="warn">Late</SketchPill>, "Late by 21 min"],
  ["18 Feb 2026", "-", <SketchPill tone="bad">Absent</SketchPill>, "No check-in"],
  ["17 Feb 2026", "08:05 - 15:33", <SketchPill tone="good">Present</SketchPill>, "On time"],
] as const;

export default function StudentAttendanceLogSketch() {
  return (
    <SketchTableCard
      title="Attendance Log"
      columns={["Date", "Time Range", "Status", "Notes"]}
      rows={rows.map((row) => [...row])}
      minWidth="640px"
    />
  );
}
