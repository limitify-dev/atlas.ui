/**
 * React Query hooks for the finance section — invoices, fee items,
 * submissions, and grace-period promises. Centralises caching so switching
 * between Finance tabs doesn't re-fetch everything from scratch.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  bulkArchiveInvoices,
  bulkDeleteInvoices,
  bulkReviewSubmissions,
  bulkUnarchiveInvoices,
  bulkUpdateInvoices,
  getAllInvoices,
  getExpiringSoonPromises,
  getInvoicesSummary,
  getPendingPromises,
  getPendingSubmissions,
  postFee,
  reviewPromise,
  type PostFeePayload,
} from '@/lib/finance';

export interface InvoiceFilters {
  status?: string;
  sectionId?: string;
  gradeId?: string;
  archived?: boolean;
}

const financeKeys = {
  all: ['finance'] as const,
  invoices: (filters?: InvoiceFilters) => ['finance', 'invoices', filters] as const,
  summary: ['finance', 'summary'] as const,
  pendingSubmissions: ['finance', 'pendingSubmissions'] as const,
  pendingPromises: ['finance', 'pendingPromises'] as const,
  expiringPromises: ['finance', 'expiringPromises'] as const,
};

export function useAllInvoices(filters: InvoiceFilters = {}) {
  const { status, sectionId, gradeId, archived } = filters;
  return useQuery({
    queryKey: financeKeys.invoices(filters),
    queryFn: () => getAllInvoices(status, sectionId, gradeId, archived),
  });
}

export function useInvoicesSummary() {
  return useQuery({
    queryKey: financeKeys.summary,
    queryFn: () => getInvoicesSummary(),
  });
}

export function usePendingSubmissions() {
  return useQuery({
    queryKey: financeKeys.pendingSubmissions,
    queryFn: () => getPendingSubmissions(),
  });
}

export function usePendingPromises() {
  return useQuery({
    queryKey: financeKeys.pendingPromises,
    queryFn: () => getPendingPromises(),
  });
}

export function useExpiringSoonPromises() {
  return useQuery({
    queryKey: financeKeys.expiringPromises,
    queryFn: () => getExpiringSoonPromises(),
  });
}

/** Every mutation below invalidates broadly — fee items are derived from the
 * whole invoice list client-side, so a narrow invalidation would risk
 * leaving stale groupings on screen. */
function useInvalidateFinance() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: financeKeys.all });
}

export function usePostFee() {
  const invalidate = useInvalidateFinance();
  return useMutation({
    mutationFn: (payload: PostFeePayload) => postFee(payload),
    onSuccess: invalidate,
  });
}

export function useBulkUpdateInvoices() {
  const invalidate = useInvalidateFinance();
  return useMutation({
    mutationFn: ({
      invoiceIds,
      patch,
    }: {
      invoiceIds: string[];
      patch: { amount?: number; currency?: string; dueDate?: string; description?: string };
    }) => bulkUpdateInvoices(invoiceIds, patch),
    onSuccess: invalidate,
  });
}

export function useBulkDeleteInvoices() {
  const invalidate = useInvalidateFinance();
  return useMutation({
    mutationFn: (invoiceIds: string[]) => bulkDeleteInvoices(invoiceIds),
    onSuccess: invalidate,
  });
}

export function useBulkArchiveInvoices() {
  const invalidate = useInvalidateFinance();
  return useMutation({
    mutationFn: (invoiceIds: string[]) => bulkArchiveInvoices(invoiceIds),
    onSuccess: invalidate,
  });
}

export function useBulkUnarchiveInvoices() {
  const invalidate = useInvalidateFinance();
  return useMutation({
    mutationFn: (invoiceIds: string[]) => bulkUnarchiveInvoices(invoiceIds),
    onSuccess: invalidate,
  });
}

export function useBulkReviewSubmissions() {
  const invalidate = useInvalidateFinance();
  return useMutation({
    mutationFn: ({
      submissionIds,
      approved,
      reviewNote,
    }: {
      submissionIds: string[];
      approved: boolean;
      reviewNote?: string;
    }) => bulkReviewSubmissions(submissionIds, approved, reviewNote),
    onSuccess: invalidate,
  });
}

export function useReviewPromise() {
  const invalidate = useInvalidateFinance();
  return useMutation({
    mutationFn: ({
      id,
      approved,
      approvalNote,
    }: {
      id: string;
      approved: boolean;
      approvalNote?: string;
    }) => reviewPromise(id, approved, approvalNote),
    onSuccess: invalidate,
  });
}
