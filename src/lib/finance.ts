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
  items: Invoice[];
  total: number;
  page: number;
  limit: number;
}

export async function getInvoices(page = 1, limit = 10, status?: string): Promise<InvoicesResponse> {
  const response = await api.get<InvoicesResponse>('/invoices', { page, limit, status });
  return response.data;
}

export async function getInvoicesSummary(): Promise<FinanceStats> {
  const response = await api.get<FinanceStats>('/invoices/summary');
  return response.data;
}
