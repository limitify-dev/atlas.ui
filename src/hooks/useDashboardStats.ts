/**
 * Hook for fetching dashboard statistics
 */

import { useEffect, useState } from 'react';
import { getDashboardStats, type DashboardStats } from '@/lib/dashboard';

interface UseDashboardStatsState {
  data: DashboardStats | null;
  isLoading: boolean;
  error: string | null;
}

export function useDashboardStats(): UseDashboardStatsState {
  const [state, setState] = useState<UseDashboardStatsState>({
    data: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    const fetchStats = async () => {
      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null }));
        const stats = await getDashboardStats();
        if (isMounted) {
          setState({ data: stats, isLoading: false, error: null });
        }
      } catch (err) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : 'Failed to load dashboard data';
          setState({ data: null, isLoading: false, error: message });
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
