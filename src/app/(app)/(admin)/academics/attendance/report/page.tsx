import { redirect } from "next/navigation";

// The attendance report now lives in the top-level Attendance module.
export default function LegacyAttendanceReportRedirect() {
  redirect("/attendance/report");
}
