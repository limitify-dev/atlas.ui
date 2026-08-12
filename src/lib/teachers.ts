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
  onLeave: number;
  byDepartment: Record<string, number>;
}

export async function getTeachers(page = 1, limit = 50, status?: string, opts?: ApiFetchOptions): Promise<TeachersResponse> {
  const response = await api.get<any>('/teachers', { page, limit, status }, opts);
  return {
    items: response.data || [],
    total: response.total || 0,
    page: response.page || 1,
    limit: response.limit || 50,
  };
}

export async function getTeacherStats(): Promise<TeacherStats> {
  const response = await api.get<TeacherStats>('/teachers/statistics');
  return response.data;
}

export async function getTeacher(id: string): Promise<Teacher> {
  const response = await api.get<Teacher>(`/teachers/${id}`);
  return response.data;
}
