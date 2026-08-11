/**
 * Hook for fetching academics statistics
 */

import { useEffect, useState } from 'react';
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
  const [state, setState] = useState<UseAcademicsStatsState>({
    attendance: null,
    conduct: null,
    students: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    const fetchStats = async () => {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));
      const [attendanceRes, conductRes, studentsRes] = await Promise.allSettled([
        getAttendanceStats(),
        getConductStats(),
        getStudentStats(),
      ]);

      if (!isMounted) return;

      const failures = [attendanceRes, conductRes, studentsRes].filter(
        (res) => res.status === 'rejected',
      ) as PromiseRejectedResult[];

      setState({
        attendance: attendanceRes.status === 'fulfilled' ? attendanceRes.value : null,
        conduct: conductRes.status === 'fulfilled' ? conductRes.value : null,
        students: studentsRes.status === 'fulfilled' ? studentsRes.value : null,
        isLoading: false,
        error:
          failures.length > 0
            ? failures
                .map((f) => (f.reason instanceof Error ? f.reason.message : 'Failed to load academics data'))
                .join('; ')
            : null,
      });
    };

    fetchStats();

    return () => {
      isMounted = false;
    };
  }, []);

  return state;
}
