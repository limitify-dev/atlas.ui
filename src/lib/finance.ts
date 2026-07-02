/**
 * Finance API client
 */

import { api } from './api';

export interface FinanceStats {
  outstandingTotal: number;
  overdueAccounts: number;
  promiseToPay: number;
  reminderDeliveryRate: number;
  totalInvoices: number;
  paidAmount: number;
  pendingAmount: number;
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
  dueDate: string;
  term?: string;
  category?: string;
  scope: 'all' | 'section' | 'grade' | 'students';
  sectionId?: string;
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
): Promise<InvoicesResponse> {
  const response = await api.get<any>('/finance/invoices', { page, limit, status, sectionId, gradeId });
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
export async function getAllInvoices(status?: string): Promise<Invoice[]> {
  const all: Invoice[] = [];
  let page = 1;
  const pageSize = 100;

  while (true) {
    const res = await getInvoices(page, pageSize, status);
    const items = res.items ?? [];
    all.push(...items);

    if (items.length < pageSize || all.length >= (res.total ?? 0)) {
      break; // last page
    }
    page++;
  }

  return all;
}

export async function getInvoicesSummary(): Promise<FinanceStats> {
  const response = await api.get<FinanceStats>('/finance/invoices/summary');
  return response.data;
}

/**
 * Post a fee to target students. This creates one invoice per matched student.
 * scope="all" targets every student in the tenant
 * scope="section" requires sectionId
 * scope="grade" requires gradeId
 * scope="students" requires studentIds array
 */
export async function postFee(payload: PostFeePayload): Promise<PostFeeResult> {
  const response = await api.post<any>('/finance/invoices/post-fee', payload);
  return response.data;
}