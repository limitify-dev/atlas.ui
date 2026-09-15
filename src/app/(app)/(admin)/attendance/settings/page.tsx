import AttendanceScheduleSettingsSketch from "@/components/admin/attendance/AttendanceScheduleSettingsSketch";

// The school-day schedule (start/end time, operating days, timezone) drives
// campus check-in lateness. Owned by the standalone Attendance module.
export default function AttendanceSettingsPage() {
  return <AttendanceScheduleSettingsSketch />;
}
