/**
 * Hook for fetching academics configuration (React Query backed)
 * grades, sections, subjects, classrooms
 */

import { useQuery } from '@tanstack/react-query';
import {
  getGrades,
  getSections,
  getSubjects,
  getClassrooms,
  type GradesResponse,
  type Section,
  type SubjectsResponse,
  type ClassroomsResponse,
} from '@/lib/academics-config';

interface UseAcademicsConfigState {
  grades: GradesResponse | null;
  sections: Section[] | null;
  subjects: SubjectsResponse | null;
  classrooms: ClassroomsResponse | null;
  isLoading: boolean;
  error: string | null;
}

async function fetchConfig() {
  const [grades, sections, subjects, classrooms] = await Promise.all([
    getGrades({ skipClientCache: true }),
    getSections(undefined, { skipClientCache: true }),
    getSubjects({ skipClientCache: true }),
    getClassrooms(undefined, { skipClientCache: true }),
  ]);
  return { grades, sections, subjects, classrooms };
}

export function useAcademicsConfig(): UseAcademicsConfigState {
  const query = useQuery({
    queryKey: ['academics-config'],
    queryFn: fetchConfig,
  });

  return {
    grades: query.data?.grades ?? null,
    sections: query.data?.sections ?? null,
    subjects: query.data?.subjects ?? null,
    classrooms: query.data?.classrooms ?? null,
    isLoading: query.isPending,
    error: query.error ? (query.error as Error).message : null,
  };
}
