/**
 * Hooks for fetching students (React Query backed)
 */

import { useQuery } from '@tanstack/react-query';
import {
  getStudents,
  getStudentStats,
  type StudentsResponse,
  type StudentStats,
  type StudentsQuery,
} from '@/lib/students';

interface UseStudentsState {
  students: StudentsResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch?: () => Promise<void>;
}

/**
 * Server-paginated + server-filtered student list. Pass page/limit and any of
 * search/gradeId/sectionId/gender/status — the server does the filtering and
 * paging, so we no longer fetch the whole roster and slice it in the browser.
 */
export function useStudents(query: StudentsQuery = {}): UseStudentsState {
  const rq = useQuery({
    queryKey: ['students', query],
    queryFn: () => getStudents(query, { skipClientCache: true }),
    // Keep the previous page's rows visible while the next page/search loads,
    // so the table doesn't flash empty on every keystroke or page change.
    placeholderData: (prev) => prev,
  });

  return {
    students: rq.data ?? null,
    isLoading: rq.isPending,
    error: rq.error ? (rq.error as Error).message : null,
    refetch: async () => {
      await rq.refetch();
    },
  };
}

/** Tenant-wide student statistics (counts, gender breakdown) — independent of
 * the current list page, so header tiles stay accurate under pagination. */
export function useStudentStats(): {
  stats: StudentStats | null;
  isLoading: boolean;
} {
  const rq = useQuery({
    queryKey: ['students', 'statistics'],
    queryFn: () => getStudentStats({ skipClientCache: true }),
  });
  return { stats: rq.data ?? null, isLoading: rq.isPending };
}
