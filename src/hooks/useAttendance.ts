/**
 * Hook for fetching attendance records
 */

import { useEffect, useState } from 'react';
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
  const [state, setState] = useState<UseAttendanceState>({
    attendance: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    const fetchAttendance = async () => {
      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null }));
        const attendance = await getAttendanceRecords(date, sectionId, page, limit);

        if (isMounted) {
          setState({
            attendance,
            isLoading: false,
            error: null,
          });
        }
      } catch (err) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : 'Failed to load attendance';
          setState({
            attendance: null,
            isLoading: false,
            error: message,
          });
        }
      }
    };

    fetchAttendance();

    return () => {
      isMounted = false;
    };
  }, [date, sectionId, page, limit]);

  return state;
}
