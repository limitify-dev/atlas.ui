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
  items: Student[];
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
  const response = await api.get<StudentsResponse>('/students', { page, limit, status });
  return response.data;
}

export async function getStudentStats(): Promise<StudentStats> {
  const response = await api.get<StudentStats>('/students/statistics');
  return response.data;
}

export async function getStudent(id: string): Promise<Student> {
  const response = await api.get<Student>(`/students/${id}`);
  return response.data;
}
