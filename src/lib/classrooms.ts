/**
 * Classrooms, Grades, Sections, and Promotions API client
 */

import { api, studioScopedPath, type ApiFetchOptions } from './api';

// Subject
export interface Subject {
  id: string;
  name: string;
  code: string;
  gradeId: string;
}

// Promotions (Cohorts / "academic year" containers)
export interface Promotion {
  id: string;
  name: string;
  entryYear: number;
  description?: string | null;
  isActive: boolean;
  /** @deprecated legacy field still referenced by academics/classrooms pages */
  archived?: boolean;
  createdAt: string;
  _count?: { students?: number; sections?: number };
}

export interface CreatePromotionInput {
  name: string;
  entryYear: number;
  description?: string;
}

export async function createPromotion(
  input: CreatePromotionInput,
): Promise<Promotion> {
  const res = await api.post<Promotion>("/promotions", input);
  return res.data;
}

export async function updatePromotion(
  id: string,
  data: Partial<CreatePromotionInput> & { isActive?: boolean },
): Promise<Promotion> {
  const res = await api.patch<Promotion>(`/promotions/${id}`, data);
  return res.data;
}

export async function deletePromotion(id: string): Promise<void> {
  await api.delete(`/promotions/${id}`);
}

/** Assign / unassign a classroom (section) to a cohort. `null` = unassign. */
export async function setSectionCohort(
  sectionId: string,
  promotionId: string | null,
): Promise<Section> {
  // The sections controller exposes update as PUT (partial — UpdateSectionDto).
  const res = await api.put<Section>(`/sections/${sectionId}`, {
    promotionId,
  });
  return res.data;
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
  /** Cohort the classroom belongs to. */
  promotionId?: string | null;
  promotion?: { id: string; name: string; entryYear?: number } | null;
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
export async function getPromotions(studioTenantId?: string): Promise<PromotionsResponse> {
  const response = await api.get<Promotion[]>(studioScopedPath('/promotions', studioTenantId));
  return {
    items: response.data || [],
    total: response.total || 0,
  };
}

export async function getPromotion(id: string): Promise<Promotion> {
  const response = await api.get<Promotion>(`/promotions/${id}`);
  return response.data;
}

export async function getGrades(
  promotionId?: string,
  opts?: ApiFetchOptions,
  studioTenantId?: string,
): Promise<GradesResponse> {
  const response = await api.get<Grade[]>(
    studioScopedPath('/grades', studioTenantId),
    { promotionId },
    opts,
  );
  return {
    items: response.data || [],
    total: response.total || 0,
  };
}

export async function getGrade(id: string): Promise<Grade> {
  const response = await api.get<Grade>(`/grades/${id}`);
  return response.data;
}

/**
 * Delete a grade. The server refuses (409) while it still has any classroom or
 * student attached — clear those first.
 */
export async function deleteGrade(id: string): Promise<void> {
  await api.delete(`/grades/${id}`);
}

export async function getSections(
  gradeId?: string,
  opts?: ApiFetchOptions,
  studioTenantId?: string,
): Promise<SectionsResponse> {
  const response = await api.get<SectionApiItem[]>(
    studioScopedPath('/sections', studioTenantId),
    { gradeId },
    opts,
  );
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

/**
 * Delete a classroom (section). The server refuses (409) while any student is
 * still assigned — move them out first.
 */
export async function deleteSection(id: string): Promise<void> {
  await api.delete(`/sections/${id}`);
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
