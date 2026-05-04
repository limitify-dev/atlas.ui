import SketchTableCard from "@/components/admin/common/SketchTableCard";

const rows = [
  ["EX-221", "Class Test", "Maths", "A", "89", "21 Jul 2022"],
  ["EX-219", "Quarterly Test", "English", "A+", "93", "14 Jun 2022"],
  ["EX-211", "Oral Test", "Physics", "B", "78", "10 Mar 2022"],
  ["EX-203", "Class Test", "Chemistry", "A", "88", "06 Jan 2022"],
];

export default function StudentExamResultsSketch() {
  return (
    <SketchTableCard
      title="Exam Results"
      columns={["Exam Id", "Type", "Subject", "Grade", "%", "Date"]}
      rows={rows.map((row) => [...row])}
    />
  );
}
