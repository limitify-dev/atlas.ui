/**
 * Hook for fetching dashboard statistics (React Query backed)
 */

import { useQuery } from '@tanstack/react-query';
import { getDashboardStats, type DashboardStats } from '@/lib/dashboard';

interface UseDashboardStatsState {
  data: DashboardStats | null;
  isLoading: boolean;
  error: string | null;
}

export function useDashboardStats(): UseDashboardStatsState {
  const query = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => getDashboardStats({ skipClientCache: true }),
  });

  return {
    data: query.data ?? null,
    isLoading: query.isPending,
    error: query.error ? (query.error as Error).message : null,
  };
}
