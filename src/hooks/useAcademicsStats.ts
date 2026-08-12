/**
 * Hook for fetching academics statistics (React Query backed)
 *
 * Each stat is its own query so one failing endpoint doesn't blank the others
 * — this preserves the partial-success behaviour of the original hook.
 */

import { useQuery } from '@tanstack/react-query';
import {
  getAttendanceStats,
  getConductStats,
  getStudentStats,
  type AttendanceStats,
  type ConductStats,
  type StudentStats,
} from '@/lib/academics';

interface UseAcademicsStatsState {
  attendance: AttendanceStats | null;
  conduct: ConductStats | null;
  students: StudentStats | null;
  isLoading: boolean;
  error: string | null;
}

export function useAcademicsStats(): UseAcademicsStatsState {
  const attendance = useQuery({
    queryKey: ['academics-stats', 'attendance'],
    queryFn: () => getAttendanceStats(undefined, { skipClientCache: true }),
  });
  const conduct = useQuery({
    queryKey: ['academics-stats', 'conduct'],
    queryFn: () => getConductStats({ skipClientCache: true }),
  });
  const students = useQuery({
    queryKey: ['academics-stats', 'students'],
    queryFn: () => getStudentStats({ skipClientCache: true }),
  });

  const errors = [attendance.error, conduct.error, students.error].filter(
    Boolean,
  ) as Error[];

  return {
    attendance: attendance.data ?? null,
    conduct: conduct.data ?? null,
    students: students.data ?? null,
    isLoading: attendance.isPending || conduct.isPending || students.isPending,
    error: errors.length > 0 ? errors.map((e) => e.message).join('; ') : null,
  };
}
