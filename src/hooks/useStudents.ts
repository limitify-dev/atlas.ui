/**
 * Hook for fetching students (React Query backed)
 */

import { useQuery } from '@tanstack/react-query';
import { getStudents, type StudentsResponse } from '@/lib/students';

interface UseStudentsState {
  students: StudentsResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch?: () => Promise<void>;
}

export function useStudents(page = 1, limit = 50, status?: string): UseStudentsState {
  const query = useQuery({
    queryKey: ['students', { page, limit, status }],
    // `skipClientCache` bypasses the api.ts in-memory result cache so React
    // Query is the single source of truth — no double caching. (It leaves the
    // Fetch cache mode alone, so browser HTTP caching still applies.)
    queryFn: () => getStudents(page, limit, status, { skipClientCache: true }),
  });

  return {
    students: query.data ?? null,
    isLoading: query.isPending,
    error: query.error ? (query.error as Error).message : null,
    refetch: async () => {
      await query.refetch();
    },
  };
}
