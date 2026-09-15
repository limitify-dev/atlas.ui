import { redirect } from "next/navigation";

// Attendance is a standalone module now; in-class oversight was retired.
export default function LegacyAcademicsAttendanceRedirect() {
  redirect("/attendance/board");
}
