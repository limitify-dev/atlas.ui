/**
 * Academics API client
 */

import { api } from './api';

export interface AttendanceStats {
  present: number;
  late: number;
  absent: number;
  excused: number;
  totalStudents: number;
  markedCount: number;
  notMarkedCount: number;
  attendanceRate: number;
  date: string;
}

export interface ConductStats {
  totalRecords: number;
  activeIncidents: number;
  resolvedIncidents: number;
  totalWarnings: number;
  totalDetentions: number;
  totalSuspensions: number;
  averagePointsDeducted: number;
}

export interface StudentStats {
  totalEnrolled: number;
  activeStudents: number;
  newAdmissionsThisMonth: number;
  pendingReviews: number;
  inactiveStudents: number;
  suspendedStudents: number;
  newAdmissionsThisWeek: number;
}

export interface CardStats {
  totalCards: number;
  activeCards: number;
  inactiveCards: number;
}

export async function getAttendanceStats(date?: string): Promise<AttendanceStats> {
  const response = await api.get<AttendanceStats>('/attendance/stats', { date });
  return response.data;
}

export async function getConductStats(): Promise<ConductStats> {
  const response = await api.get<ConductStats>('/conduct/stats/overview');
  return response.data;
}

export async function getStudentStats(): Promise<StudentStats> {
  const response = await api.get<StudentStats>('/students/statistics');
  return response.data;
}

export async function getCardStats(): Promise<CardStats> {
  const response = await api.get<CardStats>('/cards/statistics');
  return response.data;
}

export interface AtRiskStudent {
  id: string;
  currentPoints: number;
  student: {
    studentId?: string;
    firstName: string;
    lastName: string;
    grade?: { name?: string } | null;
    section?: { name?: string } | null;
  };
}

export async function getAtRiskStudents(threshold = 75): Promise<AtRiskStudent[]> {
  const response = await api.get<AtRiskStudent[]>('/conduct/stats/at-risk-students', { threshold });
  return (response.data as unknown as AtRiskStudent[]) ?? [];
}
