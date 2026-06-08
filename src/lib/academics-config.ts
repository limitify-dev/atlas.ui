/**
 * Academics configuration API client
 * Handles classrooms, grades, sections, subjects, etc.
 */

import { api } from './api';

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
  gradeName: string;
  capacity?: number;
  tenantId: string;
  createdAt: string;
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

export interface SubjectsResponse {
  items: Subject[];
  total: number;
}

export interface ClassroomsResponse {
  items: Classroom[];
  total: number;
}

export async function getGrades(): Promise<GradesResponse> {
  const response = await api.get<GradesResponse>('/academics/grades');
  return response.data;
}

export async function getSections(gradeId?: string): Promise<SectionsResponse> {
  const response = await api.get<SectionsResponse>('/sections', { gradeId });
  return response.data;
}

export async function getSubjects(): Promise<SubjectsResponse> {
  const response = await api.get<SubjectsResponse>('/subjects');
  return response.data;
}

export async function getClassrooms(gradeId?: string): Promise<ClassroomsResponse> {
  const response = await api.get<ClassroomsResponse>('/academics/classrooms', { gradeId });
  return response.data;
}
