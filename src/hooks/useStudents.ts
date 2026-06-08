/**
 * Hook for fetching students
 */

import { useEffect, useState } from 'react';
import { getStudents, type StudentsResponse } from '@/lib/students';

interface UseStudentsState {
  students: StudentsResponse | null;
  isLoading: boolean;
  error: string | null;
}

export function useStudents(page = 1, limit = 50, status?: string): UseStudentsState {
  const [state, setState] = useState<UseStudentsState>({
    students: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    const fetchStudents = async () => {
      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null }));
        const students = await getStudents(page, limit, status);

        console.log('[useStudents] Data fetched:', students);

        if (isMounted) {
          setState({
            students,
            isLoading: false,
            error: null,
          });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load students';
        console.error('[useStudents] Error:', message, err);
        if (isMounted) {
          setState({
            students: null,
            isLoading: false,
            error: message,
          });
        }
      }
    };

    fetchStudents();

    return () => {
      isMounted = false;
    };
  }, [page, limit, status]);

  return state;
}
