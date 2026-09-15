import TeacherAttendanceBoard from "@/components/teacher/TeacherAttendanceBoard";

// The teacher portal is a single flow: greet, pick a class, then check the
// campus check-in / check-out roster for that class and correct any entry a
// student missed at the gate.
export default function TeacherHomePage() {
  return <TeacherAttendanceBoard />;
}
