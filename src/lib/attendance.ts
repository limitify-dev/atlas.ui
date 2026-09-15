/**
 * Attendance API client
 */

import { api, type ApiFetchOptions } from './api';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  gradeId: string;
  gradeName: string;
  sectionId: string;
  sectionName: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  checkInTime?: string;
  checkOutTime?: string;
  notes?: string;
}

export interface AttendanceRecordsResponse {
  data?: AttendanceRecord[];
  items?: AttendanceRecord[];
  total: number;
  page: number;
  limit: number;
}

export interface AttendanceStats {
  present: number;
  absent: number;
  late: number;
  excused: number;
  totalStudents: number;
  markedCount: number;
  notMarkedCount: number;
  attendanceRate: number;
  date: string;
}

export async function getAttendanceRecords(
  date?: string,
  sectionId?: string,
  page = 1,
  limit = 50,
  opts?: ApiFetchOptions,
): Promise<AttendanceRecordsResponse> {
  const response = await api.get<any>('/attendance/records', {
    date,
    sectionId,
    page,
    limit,
  }, opts);
  // Normalize response to items format
  return {
    items: response.data || [],
    total: response.total || 0,
    page: response.page || 1,
    limit: response.limit || 50,
  };
}

export async function getAttendanceStats(date?: string): Promise<AttendanceStats> {
  const response = await api.get<AttendanceStats>('/attendance/stats', { date });
  return response.data;
}

export async function markAttendance(data: {
  studentId: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  date?: string;
  notes?: string;
}): Promise<AttendanceRecord> {
  const response = await api.post<AttendanceRecord>('/attendance/mark', data);
  return response.data;
}

// ─── Classroom attendance report (by gender + overall, for a time frame) ──────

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
  | 'today'
  | 'week'
  | 'month'
  | 'quarter'
  | 'year'
  | 'custom';

export async function getClassroomAttendanceReport(params: {
  period: AttendanceReportPeriod;
  startDate?: string;
  endDate?: string;
  gradeId?: string;
}): Promise<ClassroomAttendanceReport> {
  const response = await api.get<ClassroomAttendanceReport>(
    '/attendance/analytics/classroom-report',
    {
      period: params.period,
      startDate: params.startDate,
      endDate: params.endDate,
      gradeId: params.gradeId,
    },
    { skipClientCache: true },
  );
  return response.data;
}
