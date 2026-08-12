/**
 * Hook for fetching classrooms, grades, and sections (React Query backed)
 */

import { useQuery } from '@tanstack/react-query';
import {
  getGrades,
  getSections,
  type GradesResponse,
  type SectionsResponse,
} from '@/lib/classrooms';

interface UseClassroomsState {
  grades: GradesResponse | null;
  sections: SectionsResponse | null;
  isLoading: boolean;
  error: string | null;
}

async function fetchGradesAndSections(): Promise<{
  grades: GradesResponse;
  sections: SectionsResponse;
}> {
  // Grades are permanent (N1, P1, S1, …) — load all of them, then fan out to
  // fetch every grade's sections in parallel.
  const grades = await getGrades(undefined, { skipClientCache: true });

  let sections: SectionsResponse = { items: [], total: 0 };
  if (grades.items && grades.items.length > 0) {
    const allSections = await Promise.all(
      grades.items.map((grade) => getSections(grade.id, { skipClientCache: true })),
    );
    sections = {
      items: allSections.flatMap((s) => s.items || []),
      total: allSections.reduce((sum, s) => sum + (s.total || 0), 0),
    };
  }

  return { grades, sections };
}

// Grades are not tied to promotions, so the promotionId argument is accepted
// for call-site compatibility but does not affect the query.
export function useClassrooms(_selectedPromotionId?: string): UseClassroomsState {
  const query = useQuery({
    queryKey: ['classrooms', 'grades-and-sections'],
    queryFn: fetchGradesAndSections,
  });

  return {
    grades: query.data?.grades ?? null,
    sections: query.data?.sections ?? null,
    isLoading: query.isPending,
    error: query.error ? (query.error as Error).message : null,
  };
}
