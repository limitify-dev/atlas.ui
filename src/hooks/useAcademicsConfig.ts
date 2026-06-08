/**
 * Hook for fetching academics configuration (grades, sections, subjects, classrooms)
 */

import { useEffect, useState } from 'react';
import {
  getGrades,
  getSections,
  getSubjects,
  getClassrooms,
  type GradesResponse,
  type SectionsResponse,
  type SubjectsResponse,
  type ClassroomsResponse,
} from '@/lib/academics-config';

interface UseAcademicsConfigState {
  grades: GradesResponse | null;
  sections: SectionsResponse | null;
  subjects: SubjectsResponse | null;
  classrooms: ClassroomsResponse | null;
  isLoading: boolean;
  error: string | null;
}

export function useAcademicsConfig(): UseAcademicsConfigState {
  const [state, setState] = useState<UseAcademicsConfigState>({
    grades: null,
    sections: null,
    subjects: null,
    classrooms: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    const fetchConfig = async () => {
      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null }));
        const [grades, sections, subjects, classrooms] = await Promise.all([
          getGrades(),
          getSections(),
          getSubjects(),
          getClassrooms(),
        ]);

        if (isMounted) {
          setState({
            grades,
            sections,
            subjects,
            classrooms,
            isLoading: false,
            error: null,
          });
        }
      } catch (err) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : 'Failed to load configuration';
          setState({
            grades: null,
            sections: null,
            subjects: null,
            classrooms: null,
            isLoading: false,
            error: message,
          });
        }
      }
    };

    fetchConfig();

    return () => {
      isMounted = false;
    };
  }, []);

  return state;
}
