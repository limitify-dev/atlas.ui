/**
 * Teachers API client
 */

import { api, type ApiFetchOptions } from './api';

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
): Promise<TeachersResponse> {
  const { page = 1, limit = 50, status, search, department } = query;
  const response = await api.get<any>(
    '/teachers',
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
