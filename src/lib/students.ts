/**
 * Students API client
 */

import { api, studioScopedPath, type ApiFetchOptions } from './api';

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  /** Boarding or day scholar. Null when never recorded. */
  program?: 'BOARDING' | 'DAY' | null;
  address?: string;
  city?: string;
  country?: string;
  gradeId?: string;
  gradeName?: string;
  /** Short grade code (e.g. "S1") — combine with sectionName for a class code like "S1A". */
  gradeCode?: string;
  sectionId?: string;
  sectionName?: string;
  /** Subject combination (advanced level), resolved from the student's section. */
  combinationId?: string;
  combinationCode?: string;
  combinationName?: string;
  admissionDate?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'TRANSFERRED';
  avatar?: string;
  photoUrl?: string | null;
  card?: { id: string; cardNumber: string; status: string } | null;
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
  boarding?: number;
  day?: number;
}

export interface StudentsQuery {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  gradeId?: string;
  sectionId?: string;
  gender?: string;
  /** Combination code (e.g. "MCB") or its UUID. */
  combination?: string;
  /** Filter by whether the student has a profile photo (e-Registration triage). */
  hasPhoto?: boolean;
  /** Filter by whether the student already has an RFID card linked. */
  hasCard?: boolean;
}

function normalizeStudent(s: any): Student {
  // The API nests the combination under section; the importer/response DTO also
  // exposes it flat as `combination: { id, code, name }`.
  const comb = s.combination ?? s.section?.combination ?? null;
  return {
    ...s,
    gradeName: s.gradeName ?? s.grade?.name,
    gradeCode: s.gradeCode ?? s.grade?.code,
    sectionName: s.sectionName ?? s.section?.name,
    gradeId: s.gradeId ?? s.grade?.id,
    sectionId: s.sectionId ?? s.section?.id,
    combinationId: s.combinationId ?? comb?.id,
    combinationCode: s.combinationCode ?? comb?.code,
    combinationName: s.combinationName ?? comb?.name,
  };
}

export async function getStudents(
  query: StudentsQuery = {},
  opts?: ApiFetchOptions,
  studioTenantId?: string,
): Promise<StudentsResponse> {
  const {
    page = 1,
    limit = 50,
    status,
    search,
    gradeId,
    sectionId,
    gender,
    combination,
    hasPhoto,
    hasCard,
  } = query;
  const response = await api.get<any>(
    studioScopedPath('/students', studioTenantId),
    {
      page,
      limit,
      status,
      search,
      gradeId,
      sectionId,
      gender,
      combination,
      hasPhoto,
      hasCard,
    },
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

/**
 * Update a student. Pass a plain object for field-only edits, or a FormData
 * (with an optional `photo` file) when the profile picture changes. The API
 * layer sets the right Content-Type for each.
 */
export async function updateStudent(
  id: string,
  data: Record<string, unknown> | FormData,
): Promise<any> {
  const response = await api.put<any>(`/students/${id}`, data);
  return response.data;
}

/**
 * e-Registration: update only a student's photo. Lighter-weight than
 * updateStudent()'s full PUT — usable by STAFF, not just ADMIN.
 */
export async function updateStudentPhoto(
  id: string,
  photo: File,
  studioTenantId?: string,
): Promise<Student> {
  const fd = new FormData();
  fd.append('photo', photo);
  const response = await api.patch<Student>(
    studioScopedPath(`/students/${id}/photo`, studioTenantId),
    fd,
  );
  return response.data;
}

/** Permanently delete a student (ADMIN only). Hard delete on the server. */
export async function deleteStudent(id: string): Promise<void> {
  await api.delete(`/students/${id}`);
}

/**
 * Delete several students. There is no server bulk endpoint, so this fans out
 * one request per id (small, sequential batches to stay gentle on the API) and
 * reports which ones failed.
 */
export async function deleteStudents(
  ids: string[],
): Promise<{ deleted: number; failed: { id: string; error: string }[] }> {
  const failed: { id: string; error: string }[] = [];
  let deleted = 0;
  for (const id of ids) {
    try {
      await deleteStudent(id);
      deleted += 1;
    } catch (e) {
      failed.push({ id, error: e instanceof Error ? e.message : 'Failed' });
    }
  }
  return { deleted, failed };
}
