/**
 * Hook for fetching attendance records (React Query backed)
 */

import { useQuery } from '@tanstack/react-query';
import { getAttendanceRecords, type AttendanceRecordsResponse } from '@/lib/attendance';

interface UseAttendanceState {
  attendance: AttendanceRecordsResponse | null;
  isLoading: boolean;
  error: string | null;
}

export function useAttendance(
  date?: string,
  sectionId?: string,
  page = 1,
  limit = 50,
): UseAttendanceState {
  const query = useQuery({
    queryKey: ['attendance', { date, sectionId, page, limit }],
    queryFn: () =>
      getAttendanceRecords(date, sectionId, page, limit, { skipClientCache: true }),
  });

  return {
    attendance: query.data ?? null,
    isLoading: query.isPending,
    error: query.error ? (query.error as Error).message : null,
  };
}
