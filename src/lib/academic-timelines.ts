/**
 * Academic timelines API client.
 *
 * "Terms" in the Academic Years screen are AcademicTimeline rows with
 * `type = "TERM"`, scoped by their `academicYear` string (YYYY-YYYY).
 */

import { api } from './api';

export type AcademicWindowStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'CLOSED'
  | 'CANCELLED';

export interface AcademicTimeline {
  id: string;
  name: string;
  type: string;
  academicYear: string;
  term: string | null;
  startDate: string;
  endDate: string;
  description: string | null;
  status: AcademicWindowStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTermInput {
  name: string;
  academicYear: string;
  term?: string;
  startDate: string;
  endDate: string;
  description?: string;
}

/**
 * The academic-year string an AcademicTimeline uses for a given cohort.
 * Mirrors `PromotionsService.academicYearString` on the backend: prefer the
 * promotion name when it already looks like `YYYY-YYYY`, else derive it from
 * the entry year.
 */
export function academicYearString(promotion: {
  name: string;
  entryYear: number;
}): string {
  const name = promotion.name?.trim() ?? '';
  if (/^\d{4}-\d{4}$/.test(name)) return name;
  return `${promotion.entryYear}-${promotion.entryYear + 1}`;
}

export async function listTerms(
  academicYear: string,
): Promise<AcademicTimeline[]> {
  const res = await api.get<AcademicTimeline[]>('/academics/timelines', {
    type: 'TERM',
    academicYear,
  });
  return Array.isArray(res.data) ? res.data : [];
}

export async function createTerm(
  input: CreateTermInput,
): Promise<AcademicTimeline> {
  const res = await api.post<AcademicTimeline>('/academics/timelines', {
    ...input,
    type: 'TERM',
  });
  return res.data;
}

export async function activateTerm(id: string): Promise<AcademicTimeline> {
  const res = await api.patch<AcademicTimeline>(
    `/academics/timelines/${id}/activate`,
  );
  return res.data;
}

export async function closeTerm(id: string): Promise<AcademicTimeline> {
  const res = await api.patch<AcademicTimeline>(
    `/academics/timelines/${id}/close`,
  );
  return res.data;
}

export async function deleteTerm(id: string): Promise<void> {
  await api.delete(`/academics/timelines/${id}`);
}
