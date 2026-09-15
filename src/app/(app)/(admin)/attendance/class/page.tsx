import { redirect } from "next/navigation";

// In-class attendance was retired for this release — campus entry is the
// single source of truth. Old deep links land on the Campus Entry board.
export default function LegacyClassAttendanceRedirect() {
  redirect("/attendance/board");
}
