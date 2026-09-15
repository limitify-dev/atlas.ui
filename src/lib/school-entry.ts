/**
 * School Entry API client — campus check-in / check-out.
 * Distinct from in-class attendance (see lib/attendance.ts).
 */

import { api } from "./api";

export type EntryStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
export type EntryMethod = "CARD" | "DEVICE" | "MANUAL";

export interface SchoolEntry {
  id: string;
  studentId: string;
  date: string;
  status: EntryStatus;
  checkInAt: string | null;
  checkOutAt: string | null;
  checkInMethod: EntryMethod | null;
  checkOutMethod: EntryMethod | null;
  checkInLocation: string | null;
  checkOutLocation: string | null;
  remarks: string | null;
}

export interface RosterRow {
  studentId: string;
  displayId: string;
  name: string;
  gender: "MALE" | "FEMALE" | string;
  section: { id: string; name: string } | null;
  grade: { id: string; name: string; code: string } | null;
  entry: SchoolEntry | null;
}

export interface SchoolEntryOverview {
  period: string;
  totalStudents: number;
  records: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendanceRate: number;
}

// ─── Report (by gender + overall, per classroom, for a time frame) ───────────

export interface AttendanceBucket {
  students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  records: number;
  rate: number;
}

export interface ClassroomAttendanceRow {
  sectionId: string;
  gradeName: string;
  gradeCode: string;
  gradeLevel: number;
  sectionName: string;
  label: string;
  overall: AttendanceBucket;
  male: AttendanceBucket;
  female: AttendanceBucket;
}

export interface ClassroomAttendanceReport {
  period: { label: string; startDate: string; endDate: string };
  classrooms: ClassroomAttendanceRow[];
  totals: {
    overall: AttendanceBucket;
    male: AttendanceBucket;
    female: AttendanceBucket;
  };
}

export type AttendanceReportPeriod =
  | "today"
  | "week"
  | "month"
  | "quarter"
  | "year"
  | "custom";

export interface TrendPoint {
  date: string;
  present: number;
  late: number;
  absent: number;
  excused: number;
  total: number;
  rate: number;
}

export async function getSchoolEntryTrend(days = 14): Promise<TrendPoint[]> {
  const res = await api.get<TrendPoint[]>(
    "/school-entry/analytics/trend",
    { days },
    { skipClientCache: true },
  );
  return Array.isArray(res.data) ? res.data : [];
}

export async function getSchoolEntryOverview(params: {
  period: AttendanceReportPeriod;
  startDate?: string;
  endDate?: string;
}): Promise<SchoolEntryOverview> {
  const res = await api.get<SchoolEntryOverview>(
    "/school-entry/analytics/overview",
    params,
    { skipClientCache: true },
  );
  return res.data;
}

export async function getSchoolEntryRoster(params: {
  date: string;
  sectionId?: string;
  gradeId?: string;
}): Promise<RosterRow[]> {
  const res = await api.get<RosterRow[]>("/school-entry/roster", params, {
    skipClientCache: true,
  });
  return Array.isArray(res.data) ? res.data : [];
}

export async function recordManualEntry(body: {
  studentId: string;
  date: string;
  status: EntryStatus;
  checkInAt?: string;
  checkOutAt?: string;
  remarks?: string;
}): Promise<SchoolEntry> {
  const res = await api.post<SchoolEntry>("/school-entry/mark", body);
  return res.data;
}

export async function getStudentSchoolEntries(
  studentId: string,
  limit = 60,
): Promise<SchoolEntry[]> {
  const res = await api.get<SchoolEntry[]>(
    `/school-entry/student/${studentId}`,
    { limit },
    { skipClientCache: true },
  );
  return Array.isArray(res.data) ? res.data : [];
}

export async function getClassroomAttendanceReport(params: {
  period: AttendanceReportPeriod;
  startDate?: string;
  endDate?: string;
  gradeId?: string;
}): Promise<ClassroomAttendanceReport> {
  const res = await api.get<ClassroomAttendanceReport>(
    "/school-entry/analytics/classroom-report",
    {
      period: params.period,
      startDate: params.startDate,
      endDate: params.endDate,
      gradeId: params.gradeId,
    },
    { skipClientCache: true },
  );
  return res.data;
}
