/**
 * Finance API client
 */

import { api, type ApiFetchOptions } from './api';

export interface FinanceStats {
  outstandingTotal: number;
  overdueAccounts: number;
  promiseToPay: number;
  reminderDeliveryRate: number;
  totalInvoices: number;
  paidAmount: number;
  pendingAmount: number;
  paidInvoices?: number;
  pendingInvoices?: number;
}

export interface Invoice {
  id: string;
  studentId: string;
  studentName?: string;
  student?: {
    id: string;
    firstName: string;
    lastName: string;
    grade?: {
      id: string;
      name: string;
      code: string;
    };
    section?: {
      id: string;
      name: string;
    };
  };
  amount?: number;
  amountPaid?: number;
  amountOutstanding?: number;
  dueDate?: string;
  issueDate?: string;
  status: 'UNPAID' | 'PENDING_VERIFICATION' | 'PAID' | 'REJECTED' | 'CANCELLED' | 'OVERDUE' | 'PARTIALLY_PAID';
  invoiceNumber: string;
  feeDescription?: string;
  title?: string;
  description?: string;
  term?: string;
  category?: string;
  currency?: string;
  paymentMethod?: string;
  gracePeriodApproved?: string;
  archivedAt?: string | null;
  submissions?: Array<{ id: string; note?: string }>;
}

export interface InvoicesResponse {
  data?: Invoice[];
  items?: Invoice[];
  total: number;
  page: number;
  limit: number;
}

export interface PostFeePayload {
  title: string;
  description?: string;
  amount: string; // decimal string
  currency?: string;
  dueDate: string;
  term?: string;
  category?: string;
  scope: 'all' | 'section' | 'sections' | 'grade' | 'students';
  sectionId?: string;
  sectionIds?: string[];
  gradeId?: string;
  studentIds?: string[];
}

export interface PostFeeResult {
  scope: string;
  targeted: number;
  created: number;
  failed: number;
  errors: { index: number; studentId: string; reason: string }[];
}

/**
 * Fetch a single page of invoices
 */
export async function getInvoices(
  page = 1,
  limit = 100,
  status?: string,
  sectionId?: string,
  gradeId?: string,
  archived?: boolean,
): Promise<InvoicesResponse> {
  const response = await api.get<any>('/finance/invoices', { page, limit, status, sectionId, gradeId, archived });
  return {
    items: response.data || [],
    total: response.total || 0,
    page: response.page || 1,
    limit: response.limit || 100,
  };
}

/**
 * Fetch ALL invoices by auto-paginating (handles 800+ students)
 * The API caps limit at 100, so we fetch page by page until exhausted.
 */
export async function getAllInvoices(
  status?: string,
  sectionId?: string,
  gradeId?: string,
  archived?: boolean,
): Promise<Invoice[]> {
  const all: Invoice[] = [];
  let page = 1;
  const pageSize = 100;

  while (true) {
    const res = await getInvoices(page, pageSize, status, sectionId, gradeId, archived);
    const items = res.items ?? [];
    all.push(...items);

    if (items.length < pageSize || all.length >= (res.total ?? 0)) {
      break; // last page
    }
    page++;
  }

  return all;
}

export interface BulkDeleteResult {
  requested: number;
  deleted: number;
  skipped: number;
  notFound: number;
}

/**
 * Delete a batch of invoices. PAID and under-review invoices are skipped
 * server-side and reported in the result counts.
 */
export async function bulkDeleteInvoices(
  invoiceIds: string[],
): Promise<BulkDeleteResult> {
  const response = await api.post<BulkDeleteResult>(
    '/finance/invoices/bulk-delete',
    { invoiceIds },
  );
  return response.data;
}

/**
 * Update a single invoice (amount, currency, dueDate, description).
 */
export async function updateInvoice(
  invoiceId: string,
  patch: {
    amount?: number;
    currency?: string;
    dueDate?: string;
    description?: string;
  },
): Promise<Invoice> {
  const response = await api.patch<Invoice>(
    `/finance/invoices/${invoiceId}`,
    patch,
  );
  return response.data;
}

export interface BulkUpdateResult {
  requested: number;
  updated: number;
}

/**
 * Update a batch of invoices at once (amount, currency, dueDate, description) —
 * used to edit every invoice in a Fee Item group together.
 */
export async function bulkUpdateInvoices(
  invoiceIds: string[],
  patch: {
    amount?: number;
    currency?: string;
    dueDate?: string;
    description?: string;
  },
): Promise<BulkUpdateResult> {
  const response = await api.patch<BulkUpdateResult>('/finance/invoices/bulk', {
    invoiceIds,
    ...patch,
  });
  return response.data;
}

export interface BulkArchiveResult {
  requested: number;
  archived: number;
}

export interface BulkUnarchiveResult {
  requested: number;
  unarchived: number;
}

/**
 * Archive a batch of invoices. Reversible, and allowed regardless of
 * payment status (unlike delete) — used to archive a whole Fee Item group.
 */
export async function bulkArchiveInvoices(
  invoiceIds: string[],
): Promise<BulkArchiveResult> {
  const response = await api.post<BulkArchiveResult>(
    '/finance/invoices/bulk-archive',
    { invoiceIds },
  );
  return response.data;
}

/**
 * Restore a batch of previously archived invoices.
 */
export async function bulkUnarchiveInvoices(
  invoiceIds: string[],
): Promise<BulkUnarchiveResult> {
  const response = await api.post<BulkUnarchiveResult>(
    '/finance/invoices/bulk-unarchive',
    { invoiceIds },
  );
  return response.data;
}

export async function getInvoicesSummary(): Promise<FinanceStats> {
  const response = await api.get<FinanceStats>('/finance/invoices/summary');
  return response.data;
}

/**
 * A fee item is invoices grouped by title, aggregated server-side. The API
 * does the GROUP BY (counts, outstanding, modal due date / term / category /
 * currency, latest amount) so the client no longer fetches every invoice.
 * `invoiceIds` lets row actions (edit / delete / remind) target the group.
 */
export interface FeeItemAggregate {
  name: string;
  category: string | null;
  amount: number;
  currency: string | null;
  dueDate: string | null;
  term: string | null;
  description: string | null;
  totalStudents: number;
  outstandingStudents: number;
  createdAt: string;
  invoiceIds: string[];
}

export async function getFeeItems(
  archived = false,
  opts?: ApiFetchOptions,
): Promise<FeeItemAggregate[]> {
  const response = await api.get<FeeItemAggregate[]>(
    '/finance/invoices/fee-items',
    { archived },
    opts,
  );
  return response.data ?? [];
}

/**
 * Per-student outstanding balances, grouped server-side. Replaces fetching
 * every invoice and grouping by student in the browser.
 */
export interface OutstandingInvoiceRow {
  id: string;
  feeItemName: string;
  amountDue: number;
  amountPaid: number;
  dueDate: string;
  status: string;
  currency: string;
  parentNote?: string;
  submissionId?: string;
}
export interface StudentOutstandingGroup {
  studentId: string;
  studentName: string;
  classroomName: string;
  invoices: OutstandingInvoiceRow[];
  totalDue: number;
  totalPaid: number;
  outstanding: number;
  statusCounts: Record<string, number>;
}

export async function getStudentsOutstanding(
  filters: { status?: string; sectionId?: string; gradeId?: string } = {},
  opts?: ApiFetchOptions,
): Promise<StudentOutstandingGroup[]> {
  const response = await api.get<StudentOutstandingGroup[]>(
    '/finance/invoices/students/outstanding',
    filters,
    opts,
  );
  return response.data ?? [];
}

/**
 * Post a fee to target students. This creates one invoice per matched student.
 * scope="all" targets every student in the tenant
 * scope="section" requires sectionId
 * scope="grade" requires gradeId
 * scope="students" requires studentIds array
 */
export async function postFee(payload: PostFeePayload): Promise<PostFeeResult> {
  const response = await api.post<PostFeeResult>(
    '/finance/invoices/post-fee',
    payload,
  );
  return response.data;
}

export interface PendingSubmission {
  id: string;
  invoiceId: string;
  note?: string | null;
  amountClaimed?: number | null;
  createdAt: string;
  invoice: {
    id: string;
    title?: string | null;
    amount: number;
    dueDate?: string | null;
    student: {
      firstName: string;
      lastName: string;
      studentId: string;
      grade?: { name: string; code: string } | null;
      section?: { name: string } | null;
    };
  };
}

/**
 * Every payment submission awaiting review, across all students — powers
 * the bulk-approval panel so staff don't have to expand each student row
 * one at a time to find the ones needing action.
 */
export async function getPendingSubmissions(): Promise<PendingSubmission[]> {
  const response = await api.get<PendingSubmission[]>('/finance/submissions/pending');
  return response.data;
}

export interface BulkReviewResult {
  requested: number;
  succeeded: number;
  failed: Array<{ submissionId: string; success: false; error: string }>;
}

/**
 * Approve or reject a batch of payment submissions in a single request,
 * instead of firing one POST per submission.
 */
export async function bulkReviewSubmissions(
  submissionIds: string[],
  approved: boolean,
  reviewNote?: string,
): Promise<BulkReviewResult> {
  const response = await api.post<BulkReviewResult>('/finance/submissions/bulk-review', {
    submissionIds,
    approved,
    reviewNote,
  });
  return response.data;
}

export interface PaymentPromise {
  id: string;
  invoiceId?: string;
  promisedDate?: string;
  note?: string;
  status?: string;
  approvalNote?: string;
  invoice?: {
    id?: string;
    title?: string;
    amount?: number | string;
    amountPaid?: number | string;
    student?: {
      firstName?: string;
      lastName?: string;
      grade?: { name?: string; code?: string };
      section?: { name?: string };
    };
  };
}

/** Grace-period ("promise to pay") requests awaiting staff review. */
export async function getPendingPromises(): Promise<PaymentPromise[]> {
  const response = await api.get<PaymentPromise[]>('/finance/promises/pending');
  return Array.isArray(response.data) ? response.data : [];
}

/** Approved grace periods whose promised date is coming up soon. */
export async function getExpiringSoonPromises(): Promise<PaymentPromise[]> {
  const response = await api.get<PaymentPromise[]>('/finance/promises/expiring-soon');
  return Array.isArray(response.data) ? response.data : [];
}

/** Approve or refuse a grace-period request. */
export async function reviewPromise(
  id: string,
  approved: boolean,
  approvalNote?: string,
): Promise<void> {
  await api.post(`/finance/promises/${id}/review`, { approved, approvalNote });
}