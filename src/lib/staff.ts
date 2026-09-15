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

/** Remove a staff profile (server resets that user's role to USER). ADMIN only. */
export async function deleteStaff(id: string): Promise<void> {
  await api.delete(`/staff/${id}`);
}

/**
 * Remove several staff profiles. No server bulk endpoint — fan out one request
 * per id (sequential) and report which ones failed.
 */
export async function deleteStaffMembers(
  ids: string[],
): Promise<{ deleted: number; failed: { id: string; error: string }[] }> {
  const failed: { id: string; error: string }[] = [];
  let deleted = 0;
  for (const id of ids) {
    try {
      await deleteStaff(id);
      deleted += 1;
    } catch (e) {
      failed.push({ id, error: e instanceof Error ? e.message : 'Failed' });
    }
  }
  return { deleted, failed };
}

/** Re-send the account-setup invite email to a staff member still onboarding. */
export async function resendStaffInvite(
  id: string,
): Promise<{ sent: boolean; email: string }> {
  const response = await api.post<{ sent: boolean; email: string }>(
    `/staff/${id}/resend-invite`,
    {},
  );
  return response.data;
}
