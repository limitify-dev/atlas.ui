/**
 * Students API client
 */

import { api } from './api';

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

export async function getStudents(page = 1, limit = 50, status?: string): Promise<StudentsResponse> {
  const response = await api.get<any>('/students', { page, limit, status });
  // The API returns { data, total, page, limit }, normalize to items
  return {
    items: response.data || [],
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
