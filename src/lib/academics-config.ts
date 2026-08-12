/**
 * Academics configuration API client
 * Handles classrooms, grades, sections, subjects, etc.
 */

import { api, type ApiFetchOptions } from './api';

export interface Grade {
  id: string;
  name: string;
  level: number;
  academicYear?: string;
  createdAt: string;
}

export interface Section {
  id: string;
  name: string;
  gradeId: string;
  tenantId: string;
  isActive?: boolean;
  capacity?: number;
  createdAt?: string;
  grade: { id: string; name: string; code?: string; level?: number; educationLevel?: string };
  promotion?: { id: string; name: string; entryYear?: number } | null;
  combination?: { id: string; name: string; code: string } | null;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  description?: string;
  creditHours?: number;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface Classroom {
  id: string;
  name: string;
  gradeId: string;
  gradeName: string;
  sectionId?: string;
  sectionName?: string;
  teacherId?: string;
  teacherName?: string;
  studentCount: number;
  capacity?: number;
  createdAt: string;
}

export interface GradesResponse {
  items: Grade[];
  total: number;
}

export interface SectionsResponse {
  items: Section[];
  total: number;
}

export type SectionsResult = SectionsResponse | Section[];

export interface SubjectsResponse {
  items: Subject[];
  total: number;
}

export interface ClassroomsResponse {
  items: Classroom[];
  total: number;
}

export async function getGrades(opts?: ApiFetchOptions): Promise<GradesResponse> {
  const response = await api.get<GradesResponse>('/academics/grades', undefined, opts);
  return response.data;
}

export async function getSections(gradeId?: string, opts?: ApiFetchOptions): Promise<Section[]> {
  const response = await api.get<SectionsResult>('/sections', gradeId ? { gradeId } : undefined, opts);
  const raw = response.data;
  // Backend returns a flat array; wrapper shape is a fallback for future pagination
  if (Array.isArray(raw)) return raw;
  return (raw as SectionsResponse).items ?? [];
}

export async function getSubjects(opts?: ApiFetchOptions): Promise<SubjectsResponse> {
  const response = await api.get<SubjectsResponse>('/subjects', undefined, opts);
  return response.data;
}

export async function getClassrooms(gradeId?: string, opts?: ApiFetchOptions): Promise<ClassroomsResponse> {
  const response = await api.get<ClassroomsResponse>('/academics/classrooms', { gradeId }, opts);
  return response.data;
}
