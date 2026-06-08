/**
 * Attendance API client
 */

import { api } from './api';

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
  items: AttendanceRecord[];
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
): Promise<AttendanceRecordsResponse> {
  const response = await api.get<AttendanceRecordsResponse>('/attendance/records', {
    date,
    sectionId,
    page,
    limit,
  });
  return response.data;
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
