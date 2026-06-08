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
  studentName: string;
  amount: number;
  amountPaid: number;
  amountOutstanding: number;
  dueDate: string;
  issueDate: string;
  status: 'ISSUED' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  invoiceNumber: string;
  feeDescription: string;
}

export interface InvoicesResponse {
  data?: Invoice[];
  items?: Invoice[];
  total: number;
  page: number;
  limit: number;
}

export async function getInvoices(page = 1, limit = 10, status?: string): Promise<InvoicesResponse> {
  const response = await api.get<any>('/finance/invoices', { page, limit, status });
  // Normalize response to items format
  return {
    items: response.data || [],
    total: response.total || 0,
    page: response.page || 1,
    limit: response.limit || 10,
  };
}

export async function getInvoicesSummary(): Promise<FinanceStats> {
  const response = await api.get<FinanceStats>('/finance/invoices/summary');
  return response.data;
}
