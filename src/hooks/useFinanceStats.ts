/**
 * Hook for fetching finance statistics
 */

import { useEffect, useState } from 'react';
import { getInvoices, type InvoicesResponse } from '@/lib/finance';

interface UseFinanceStatsState {
  invoices: InvoicesResponse | null;
  isLoading: boolean;
  error: string | null;
}

export function useFinanceStats(): UseFinanceStatsState {
  const [state, setState] = useState<UseFinanceStatsState>({
    invoices: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    const fetchStats = async () => {
      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null }));
        const invoices = await getInvoices(1, 100, 'OVERDUE');

        if (isMounted) {
          setState({
            invoices,
            isLoading: false,
            error: null,
          });
        }
      } catch (err) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : 'Failed to load finance data';
          setState({
            invoices: null,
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
