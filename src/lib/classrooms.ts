/**
 * Classrooms, Grades, Sections, and Promotions API client
 */

import { api, type ApiFetchOptions } from './api';

// Subject
export interface Subject {
  id: string;
  name: string;
  code: string;
  gradeId: string;
}

// Promotions (Academic Years)
export interface Promotion {
  id: string;
  name: string;
  entryYear: number;
  archived: boolean;
  createdAt: string;
}

export interface PromotionsResponse {
  data?: Promotion[];
  items?: Promotion[];
  total: number;
}

// Grades (Education Levels)
export type EducationLevel = 'ORDINARY' | 'ADVANCED' | 'PRIMARY' | 'NURSERY';
export type SchoolLevel = 'PRIMARY' | 'SENIOR' | 'NURSERY';

export interface Grade {
  id: string;
  name: string;
  code: string;
  level: number;
  schoolLevel: SchoolLevel;
  educationLevel: EducationLevel;
  promotionId?: string;
  tenantId: string;
  createdAt: string;
}

export interface GradesResponse {
  data?: Grade[];
  items?: Grade[];
  total: number;
}

// Sections (Classrooms)
export interface Section {
  id: string;
  name: string;
  gradeId: string;
  gradeName?: string;
  capacity?: number;
  studentCount?: number;
  teacherId?: string;
  teacherName?: string;
  tenantId: string;
  createdAt: string;
}

export interface SectionsResponse {
  data?: Section[];
  items?: Section[];
  total: number;
}

// Combined Classroom (Grade + Section)
export interface Classroom {
  id: string;
  gradeId: string;
  gradeName: string;
  sectionId: string;
  sectionName: string;
  capacity: number;
  studentCount: number;
  teacherId?: string;
  teacherName?: string;
}

type SectionApiItem = Section & {
  grade?: { name?: string };
  _count?: { students?: number };
};

// API Functions
export async function getPromotions(): Promise<PromotionsResponse> {
  const response = await api.get<Promotion[]>('/promotions');
  return {
    items: response.data || [],
    total: response.total || 0,
  };
}

export async function getPromotion(id: string): Promise<Promotion> {
  const response = await api.get<Promotion>(`/promotions/${id}`);
  return response.data;
}

export async function getGrades(promotionId?: string, opts?: ApiFetchOptions): Promise<GradesResponse> {
  const response = await api.get<Grade[]>('/grades', { promotionId }, opts);
  return {
    items: response.data || [],
    total: response.total || 0,
  };
}

export async function getGrade(id: string): Promise<Grade> {
  const response = await api.get<Grade>(`/grades/${id}`);
  return response.data;
}

export async function getSections(gradeId?: string, opts?: ApiFetchOptions): Promise<SectionsResponse> {
  const response = await api.get<SectionApiItem[]>('/sections', { gradeId }, opts);
  const sections = (response.data || []).map((section) => ({
    ...section,
    gradeName: section.gradeName ?? section.grade?.name,
    studentCount: section.studentCount ?? section._count?.students ?? 0,
  }));
  return {
    items: sections,
    total: response.total ?? sections.length,
  };
}

export async function getSection(id: string): Promise<Section> {
  const response = await api.get<Section>(`/sections/${id}`);
  return response.data;
}

export async function getSubjects(gradeId?: string): Promise<Subject[]> {
  const response = await api.get<Subject[]>('/subjects', { gradeId });
  return response.data || [];
}

// Combined classroom data
export async function getClassroomsByGrade(gradeId: string): Promise<Classroom[]> {
  const sectionsRes = await getSections(gradeId);
  const grade = await getGrade(gradeId);

  return (sectionsRes.items || []).map((section) => ({
    id: section.id,
    gradeId: grade.id,
    gradeName: grade.name,
    sectionId: section.id,
    sectionName: section.name,
    capacity: section.capacity || 0,
    studentCount: section.studentCount || 0,
    teacherId: section.teacherId,
    teacherName: section.teacherName,
  }));
}
