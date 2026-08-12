/**
 * Hooks for fetching teachers (React Query backed)
 */

import { useQuery } from '@tanstack/react-query';
import {
  getTeachers,
  getTeacherStats,
  type TeachersResponse,
  type TeacherStats,
  type TeachersQuery,
} from '@/lib/teachers';

interface UseTeachersState {
  teachers: TeachersResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch?: () => Promise<void>;
}

/**
 * Server-paginated + server-filtered teacher list. Pass page/limit and any of
 * search/department/status — no more fetching the whole roster and slicing it
 * in the browser.
 */
export function useTeachers(query: TeachersQuery = {}): UseTeachersState {
  const rq = useQuery({
    queryKey: ['teachers', query],
    queryFn: () => getTeachers(query, { skipClientCache: true }),
    placeholderData: (prev) => prev,
  });

  return {
    teachers: rq.data ?? null,
    isLoading: rq.isPending,
    error: rq.error ? (rq.error as Error).message : null,
    refetch: async () => {
      await rq.refetch();
    },
  };
}

/** Tenant-wide teacher statistics (counts, gender, department names) —
 * independent of the current list page. */
export function useTeacherStats(): {
  stats: TeacherStats | null;
  isLoading: boolean;
} {
  const rq = useQuery({
    queryKey: ['teachers', 'statistics'],
    queryFn: () => getTeacherStats({ skipClientCache: true }),
  });
  return { stats: rq.data ?? null, isLoading: rq.isPending };
}
