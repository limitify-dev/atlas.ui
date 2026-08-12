/**
 * Students API client
 */

import { api, type ApiFetchOptions } from './api';

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  address?: string;
  city?: string;
  country?: string;
  gradeId?: string;
  gradeName?: string;
  sectionId?: string;
  sectionName?: string;
  admissionDate?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'TRANSFERRED';
  avatar?: string;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentsResponse {
  data?: Student[];
  items?: Student[];
  total: number;
  page: number;
  limit: number;
}

export interface StudentStats {
  totalEnrolled: number;
  activeStudents: number;
  inactiveStudents: number;
  newAdmissionsThisMonth: number;
  newAdmissionsThisWeek: number;
  male: number;
  female: number;
}

export interface StudentsQuery {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  gradeId?: string;
  sectionId?: string;
  gender?: string;
}

function normalizeStudent(s: any): Student {
  return {
    ...s,
    gradeName: s.gradeName ?? s.grade?.name,
    sectionName: s.sectionName ?? s.section?.name,
    gradeId: s.gradeId ?? s.grade?.id,
    sectionId: s.sectionId ?? s.section?.id,
  };
}

export async function getStudents(
  query: StudentsQuery = {},
  opts?: ApiFetchOptions,
): Promise<StudentsResponse> {
  const { page = 1, limit = 50, status, search, gradeId, sectionId, gender } = query;
  const response = await api.get<any>(
    '/students',
    { page, limit, status, search, gradeId, sectionId, gender },
    opts,
  );
  const raw: any[] = response.data || [];
  return {
    items: raw.map(normalizeStudent),
    total: response.total || 0,
    page: response.page || 1,
    limit: response.limit || 50,
  };
}

export async function getStudentStats(opts?: ApiFetchOptions): Promise<StudentStats> {
  const response = await api.get<StudentStats>('/students/statistics', undefined, opts);
  return response.data;
}

export async function getStudent(id: string): Promise<Student> {
  const response = await api.get<Student>(`/students/${id}`);
  return response.data;
}
