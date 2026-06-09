import { api } from './api';

export interface Staff {
  id: string;
  firstName: string;
  lastName: string;
  department?: string;
  staffRole?: string;          // the staff-specific role field
  photoUrl?: string;
  joiningDate?: string;
  tenantId: string;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    status?: string;
  };
}

export interface StaffResponse {
  items: Staff[];
  total: number;
}

export async function getStaffList(page = 1, limit = 100): Promise<StaffResponse> {
  const response = await api.get<any>('/staff', { page, limit });
  // API returns array directly or wrapped
  const items: any[] = Array.isArray(response.data) ? response.data : [];
  return {
    items,
    total: items.length,
  };
}
