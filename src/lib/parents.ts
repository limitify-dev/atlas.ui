import { api } from "./api";

export type ParentChild = {
  id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  photoUrl?: string | null;
  gradeName: string;
  sectionName: string;
  isPrimaryContact: boolean;
};

export type ParentDirectoryEntry = {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  relationship?: string | null;
  occupation?: string | null;
  email?: string | null;
  phone?: string | null;
  status: string;
  createdAt: string;
  children: ParentChild[];
};

export type ParentDirectoryResponse = {
  items: ParentDirectoryEntry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type ParentProfile = Omit<ParentDirectoryEntry, "children"> & {
  updatedAt: string;
  lastLoginAt?: string | null;
  accountCreatedAt: string;
  children: Array<
    ParentChild & {
      dateOfBirth?: string;
      email?: string | null;
      phone?: string | null;
      linkedAt: string;
    }
  >;
};

export async function getParentDirectory(
  page = 1,
  limit = 20,
  search?: string,
): Promise<ParentDirectoryResponse> {
  const response = await api.get<ParentDirectoryEntry[]>("/parents/directory", {
    search: search || undefined,
    page,
    limit,
  });
  const total = response.total ?? 0;
  return {
    items: response.data ?? [],
    total,
    page: response.page ?? page,
    limit: response.limit ?? limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getParentProfile(id: string) {
  const response = await api.get<ParentProfile>(`/parents/directory/${id}`);
  return response.data;
}

export async function updateParentContact(
  id: string,
  data: { email?: string; phone?: string },
): Promise<ParentProfile> {
  const response = await api.patch<ParentProfile>(`/parents/directory/${id}`, data);
  return response.data;
}
