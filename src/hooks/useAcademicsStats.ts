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
      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null }));
        const [attendance, conduct, students] = await Promise.all([
          getAttendanceStats(),
          getConductStats(),
          getStudentStats(),
        ]);

        if (isMounted) {
          setState({
            attendance,
            conduct,
            students,
            isLoading: false,
            error: null,
          });
        }
      } catch (err) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : 'Failed to load academics data';
          setState({
            attendance: null,
            conduct: null,
            students: null,
            isLoading: false,
            error: message,
          });
        }
      }
    };

    fetchStats();

    return () => {
      isMounted = false;
    };
  }, []);

  return state;
}
