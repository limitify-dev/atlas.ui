import { api } from './api';

export interface Staff {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  employeeId?: string;
  jobTitle?: string;
  department?: string;
  gender?: 'MALE' | 'FEMALE';
  status?: 'ACTIVE' | 'ON_LEAVE' | 'INACTIVE';
  joinDate?: string;
  role?: string;
  tenantId: string;
  createdAt: string;
}

export interface StaffResponse {
  items: Staff[];
  total: number;
  page: number;
  limit: number;
}

export async function getStaffList(page = 1, limit = 100): Promise<StaffResponse> {
  const response = await api.get<any>('/staff', { page, limit });
  return {
    items: response.data || [],
    total: response.total || 0,
    page: response.page || 1,
    limit: response.limit || 100,
  };
}
