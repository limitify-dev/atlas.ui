/**
 * Hook for fetching students
 */

import { useCallback, useEffect, useState } from 'react';
import { getStudents, type StudentsResponse } from '@/lib/students';

interface UseStudentsState {
  students: StudentsResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch?: () => Promise<void>;
}

export function useStudents(page = 1, limit = 50, status?: string): UseStudentsState {
  const [state, setState] = useState<UseStudentsState>({
    students: null,
    isLoading: true,
    error: null,
  });

  const fetchStudents = useCallback(async () => {
    try {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));
      const students = await getStudents(page, limit, status);
      setState({
        students,
        isLoading: false,
        error: null,
        refetch: fetchStudents,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load students';
      setState({
        students: null,
        isLoading: false,
        error: message,
        refetch: fetchStudents,
      });
    }
  }, [page, limit, status]);

  useEffect(() => {
    let isMounted = true;

    if (isMounted) {
      fetchStudents();
    }

    return () => {
      isMounted = false;
    };
  }, [fetchStudents]);

  return state;
}
