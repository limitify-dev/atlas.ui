/**
 * Hook for fetching classrooms, grades, sections, and promotions
 */

import { useEffect, useState } from 'react';
import {
  getPromotions,
  getGrades,
  getSections,
  type PromotionsResponse,
  type GradesResponse,
  type SectionsResponse,
} from '@/lib/classrooms';

interface UseClassroomsState {
  promotions: PromotionsResponse | null;
  grades: GradesResponse | null;
  sections: SectionsResponse | null;
  isLoading: boolean;
  error: string | null;
}

export function useClassrooms(selectedPromotionId?: string): UseClassroomsState {
  const [state, setState] = useState<UseClassroomsState>({
    promotions: null,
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

        const promotions = await getPromotions();
        const promotionId = selectedPromotionId || promotions.items?.[0]?.id;

        let grades: GradesResponse = { items: [], total: 0 };
        let sections: SectionsResponse = { items: [], total: 0 };

        if (promotionId) {
          grades = await getGrades(promotionId);

          // Get sections for all grades
          if (grades.items && grades.items.length > 0) {
            const allSections = await Promise.all(
              grades.items.map((grade) => getSections(grade.id))
            );
            sections = {
              items: allSections.flatMap((s) => s.items || []),
              total: allSections.reduce((sum, s) => sum + (s.total || 0), 0),
            };
          }
        }

        if (isMounted) {
          setState({
            promotions,
            grades,
            sections,
            isLoading: false,
            error: null,
          });
        }
      } catch (err) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : 'Failed to load classrooms';
          setState({
            promotions: null,
            grades: null,
            sections: null,
            isLoading: false,
            error: message,
          });
        }
      }
    };

    fetchClassrooms();

    return () => {
      isMounted = false;
    };
  }, [selectedPromotionId]);

  return state;
}
