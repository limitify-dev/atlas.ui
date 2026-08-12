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
  totalStudents: number;
  activeStudents: number;
  inactiveStudents: number;
  newThisMonth: number;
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

export async function getStudents(page = 1, limit = 50, status?: string, opts?: ApiFetchOptions): Promise<StudentsResponse> {
  const response = await api.get<any>('/students', { page, limit, status }, opts);
  const raw: any[] = response.data || [];
  return {
    items: raw.map(normalizeStudent),
    total: response.total || 0,
    page: response.page || 1,
    limit: response.limit || 50,
  };
}

export async function getStudentStats(): Promise<StudentStats> {
  const response = await api.get<StudentStats>('/students/statistics');
  return response.data;
}

export async function getStudent(id: string): Promise<Student> {
  const response = await api.get<Student>(`/students/${id}`);
  return response.data;
}
