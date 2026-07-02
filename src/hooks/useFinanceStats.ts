/**
 * Hook for fetching finance statistics
 */

import { useEffect, useState } from 'react';
import { getAllInvoices, getInvoicesSummary, type InvoicesResponse, type FinanceStats, type Invoice } from '@/lib/finance';

interface UseFinanceStatsState {
  invoices: InvoicesResponse | null;
  summary: FinanceStats | null;
  isLoading: boolean;
  error: string | null;
}

export function useFinanceStats(): UseFinanceStatsState {
  const [state, setState] = useState<UseFinanceStatsState>({
    invoices: null,
    summary: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;

    const fetchStats = async () => {
      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null }));

        // Fetch all invoices and compute summary from them
        const invoices = await getAllInvoices();
        const items = invoices || [];

        // Compute summary stats from all invoices
        const totalInvoices = items.length;
        const toNum = (v: any) => {
          if (typeof v === 'number') return v;
          if (typeof v === 'string') return parseFloat(v) || 0;
          return 0;
        };
        const paidAmount = items
          .filter((i) => i.status === 'PAID')
          .reduce((sum, i) => sum + toNum(i.amountPaid), 0);
        const outstandingTotal = items
          .filter((i) => i.status !== 'PAID' && i.status !== 'CANCELLED')
          .reduce((sum, i) => {
            const amount = toNum(i.amount);
            const paid = toNum(i.amountPaid);
            return sum + Math.max(0, amount - paid);
          }, 0);
        const pendingAmount = outstandingTotal;
        const overdueAccounts = items.filter(
          (i) => (i.status === 'UNPAID' || i.status === 'PARTIALLY_PAID') && i.dueDate && new Date(i.dueDate) < new Date()
        ).length;

        const computedSummary = {
          totalInvoices,
          paidAmount,
          pendingAmount,
          outstandingTotal,
          overdueAccounts,
          promiseToPay: 0,
          reminderDeliveryRate: 0,
        };

        if (isMounted) {
          setState({
            invoices: { items, total: totalInvoices, page: 1, limit: totalInvoices },
            summary: computedSummary,
            isLoading: false,
            error: null,
          });
        }
      } catch (err) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : 'Failed to load finance data';
          setState({
            invoices: null,
            summary: null,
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
