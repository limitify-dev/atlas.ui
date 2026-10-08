/**
 * Teachers API client
 */

import { api, studioScopedPath, type ApiFetchOptions } from './api';

export interface Teacher {
  id: string;
  teacherId?: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  gender?: string;
  employeeId?: string;
  department?: string;
  subject?: string;
  qualifications?: string;
  bio?: string;
  avatar?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE' | 'RESIGNED';
  joinDate?: string;
  joiningDate?: string;
  tenantId: string;
  createdAt: string;
}

export interface TeachersResponse {
  data?: Teacher[];
  items?: Teacher[];
  total: number;
  page: number;
  limit: number;
}

export interface TeacherStats {
  totalTeachers: number;
  activeTeachers: number;
  newJoinersThisMonth: number;
  departmentsCount: number;
  male: number;
  female: number;
  departments: string[];
}

export interface TeachersQuery {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  department?: string;
}

export async function getTeachers(
  query: TeachersQuery = {},
  opts?: ApiFetchOptions,
  studioTenantId?: string,
): Promise<TeachersResponse> {
  const { page = 1, limit = 50, status, search, department } = query;
  const response = await api.get<any>(
    studioScopedPath('/teachers', studioTenantId),
    { page, limit, status, search, department },
    opts,
  );
  return {
    items: response.data || [],
    total: response.total || 0,
    page: response.page || 1,
    limit: response.limit || 50,
  };
}

export async function getTeacherStats(opts?: ApiFetchOptions): Promise<TeacherStats> {
  const response = await api.get<TeacherStats>('/teachers/statistics', undefined, opts);
  return response.data;
}

export async function getTeacher(id: string): Promise<Teacher> {
  const response = await api.get<Teacher>(`/teachers/${id}`);
  return response.data;
}

/**
 * Update a teacher. Pass a plain object for field-only edits, or a FormData
 * (with an optional `photo` file) when the profile picture changes.
 */
export async function updateTeacher(
  id: string,
  data: Record<string, unknown> | FormData,
): Promise<any> {
  const response = await api.put<any>(`/teachers/${id}`, data);
  return response.data;
}

/** Permanently delete a teacher (ADMIN only). Hard delete on the server. */
export async function deleteTeacher(id: string): Promise<void> {
  await api.delete(`/teachers/${id}`);
}

/**
 * Delete several teachers. No server bulk endpoint — fan out one request per id
 * (sequential) and report which ones failed.
 */
export async function deleteTeachers(
  ids: string[],
): Promise<{ deleted: number; failed: { id: string; error: string }[] }> {
  const failed: { id: string; error: string }[] = [];
  let deleted = 0;
  for (const id of ids) {
    try {
      await deleteTeacher(id);
      deleted += 1;
    } catch (e) {
      failed.push({ id, error: e instanceof Error ? e.message : 'Failed' });
    }
  }
  return { deleted, failed };
}

/** Re-send the account-setup invite email to a teacher still onboarding. */
export async function resendTeacherInvite(
  id: string,
): Promise<{ sent: boolean; email: string }> {
  const response = await api.post<{ sent: boolean; email: string }>(
    `/teachers/${id}/resend-invite`,
    {},
  );
  return response.data;
}
