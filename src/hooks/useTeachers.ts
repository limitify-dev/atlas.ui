/**
 * Hook for fetching teachers
 */

import { useEffect, useState } from 'react';
import { getTeachers, type TeachersResponse } from '@/lib/teachers';

interface UseTeachersState {
  teachers: TeachersResponse | null;
  isLoading: boolean;
  error: string | null;
}

export function useTeachers(page = 1, limit = 50, status?: string): UseTeachersState {
  const [state, setState] = useState<UseTeachersState>({
    teachers: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    const fetchTeachers = async () => {
      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null }));
        const teachers = await getTeachers(page, limit, status);

        if (isMounted) {
          setState({
            teachers,
            isLoading: false,
            error: null,
          });
        }
      } catch (err) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : 'Failed to load teachers';
          setState({
            teachers: null,
            isLoading: false,
            error: message,
          });
        }
      }
    };

    fetchTeachers();

    return () => {
      isMounted = false;
    };
  }, [page, limit, status]);

  return state;
}
