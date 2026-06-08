/**
 * Hook for fetching conduct/discipline records
 */

import { useEffect, useState } from 'react';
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
  const [state, setState] = useState<UseConductRecordsState>({
    records: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    const fetchRecords = async () => {
      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null }));
        const records = await getConductRecords(page, limit, status);

        if (isMounted) {
          setState({
            records,
            isLoading: false,
            error: null,
          });
        }
      } catch (err) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : 'Failed to load conduct records';
          setState({
            records: null,
            isLoading: false,
            error: message,
          });
        }
      }
    };

    fetchRecords();

    return () => {
      isMounted = false;
    };
  }, [page, limit, status]);

  return state;
}
