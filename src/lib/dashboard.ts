/**
 * Dashboard API client
 * Fetches and manages dashboard statistics
 */

import { api, type ApiFetchOptions } from './api';

export interface DashboardStats {
  // Core stats
  totalStudents: number;
  activeClasses: number;
  totalTeachers: number;
  totalUsers: number;

  // Attendance
  attendanceRate: string;
  attendanceChange: string;
  todayPresent: number;
  todayTotal: number;
  /** Students checked in today and not yet checked out. */
  onCampusNow: number;
  /** Students under 80% present-or-late over the last 30 school days. */
  chronicAbsentees: number;
  /** School days with data in that 30-day window (0 = metric suppressed). */
  chronicWindowDays: number;

  // Permissions
  pendingPermissions: number;
  activePermissions: number;
  todayApprovedPermissions: number;

  // Conduct
  activeIncidents: number;

  // Finance
  openInvoices: number;
  pendingPaymentSubmissions: number;
  partiallyPaidInvoices: number;

  // Charts
  weeklyChartData: Array<{
    day: string;
    date: string;
    present: number;
    total: number;
    rate: number;
  }>;

  // Recent activity
  recentAttendance: Array<{
    id: string;
    studentName: string;
    studentId: string;
    grade: string;
    section: string;
    status: string;
    checkInTime: string;
    createdAt: string;
  }>;

  recentPermissions: Array<{
    id: string;
    studentName: string;
    studentId: string;
    reason: string;
    status: string;
    permissionType: string;
    fromDate: string;
    toDate: string;
    createdAt: string;
  }>;
}

export async function getDashboardStats(opts?: ApiFetchOptions): Promise<DashboardStats> {
  const response = await api.get<DashboardStats>('/dashboard/stats', undefined, opts);
  return response.data;
}
