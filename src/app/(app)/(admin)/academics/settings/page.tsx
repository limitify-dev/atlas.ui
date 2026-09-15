import { redirect } from "next/navigation";

// The school-day schedule moved to the Attendance module (it governs campus
// check-in lateness).
export default function LegacyAcademicsSettingsRedirect() {
  redirect("/attendance/settings");
}
