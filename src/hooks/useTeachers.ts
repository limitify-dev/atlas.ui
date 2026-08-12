/**
 * Hook for fetching teachers (React Query backed)
 */

import { useQuery } from '@tanstack/react-query';
import { getTeachers, type TeachersResponse } from '@/lib/teachers';

interface UseTeachersState {
  teachers: TeachersResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch?: () => Promise<void>;
}

export function useTeachers(page = 1, limit = 50, status?: string): UseTeachersState {
  const query = useQuery({
    queryKey: ['teachers', { page, limit, status }],
    queryFn: () => getTeachers(page, limit, status, { skipClientCache: true }),
  });

  return {
    teachers: query.data ?? null,
    isLoading: query.isPending,
    error: query.error ? (query.error as Error).message : null,
    refetch: async () => {
      await query.refetch();
    },
  };
}
