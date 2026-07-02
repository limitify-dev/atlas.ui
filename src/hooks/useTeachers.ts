/**
 * Hook for fetching teachers
 */

import { useCallback, useEffect, useState } from 'react';
import { getTeachers, type TeachersResponse } from '@/lib/teachers';

interface UseTeachersState {
  teachers: TeachersResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch?: () => Promise<void>;
}

export function useTeachers(page = 1, limit = 50, status?: string): UseTeachersState {
  const [state, setState] = useState<UseTeachersState>({
    teachers: null,
    isLoading: true,
    error: null,
  });

  const fetchTeachers = useCallback(async () => {
    try {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));
      const teachers = await getTeachers(page, limit, status);
      setState({
        teachers,
        isLoading: false,
        error: null,
        refetch: fetchTeachers,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load teachers';
      setState({
        teachers: null,
        isLoading: false,
        error: message,
        refetch: fetchTeachers,
      });
    }
  }, [page, limit, status]);

  useEffect(() => {
    let isMounted = true;

    if (isMounted) {
      fetchTeachers();
    }

    return () => {
      isMounted = false;
    };
  }, [fetchTeachers]);

  return state;
}
