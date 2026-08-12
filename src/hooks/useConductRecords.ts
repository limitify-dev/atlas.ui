/**
 * Hook for fetching conduct/discipline records (React Query backed)
 */

import { useQuery } from '@tanstack/react-query';
import { getConductRecords, type ConductRecordsResponse } from '@/lib/conduct';

interface UseConductRecordsState {
  records: ConductRecordsResponse | null;
  isLoading: boolean;
  error: string | null;
}

export function useConductRecords(
  page = 1,
  limit = 50,
  status?: string,
): UseConductRecordsState {
  const query = useQuery({
    queryKey: ['conduct-records', { page, limit, status }],
    queryFn: () => getConductRecords(page, limit, status, { skipClientCache: true }),
  });

  return {
    records: query.data ?? null,
    isLoading: query.isPending,
    error: query.error ? (query.error as Error).message : null,
  };
}
