/**
 * Hook for fetching classrooms, grades, sections, and promotions
 */

import { useEffect, useState } from 'react';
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

// Grades are not tied to promotions — they are permanent (N1, P1, S1, etc.)
// Sections optionally carry a promotionId for cohort tracking
export function useClassrooms(_selectedPromotionId?: string): UseClassroomsState {
  const [state, setState] = useState<UseClassroomsState>({
    grades: null,
    sections: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    const fetchClassrooms = async () => {
      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null }));

        // Grades are permanent — load all of them
        const grades = await getGrades();

        let sections: SectionsResponse = { items: [], total: 0 };
        if (grades.items && grades.items.length > 0) {
          const allSections = await Promise.all(
            grades.items.map((grade) => getSections(grade.id))
          );
          sections = {
            items: allSections.flatMap((s) => s.items || []),
            total: allSections.reduce((sum, s) => sum + (s.total || 0), 0),
          };
        }

        if (isMounted) {
          setState({ grades, sections, isLoading: false, error: null });
        }
      } catch (err) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : 'Failed to load classrooms';
          setState({ grades: null, sections: null, isLoading: false, error: message });
        }
      }
    };

    fetchClassrooms();
    return () => { isMounted = false; };
  }, []);

  return state;
}
