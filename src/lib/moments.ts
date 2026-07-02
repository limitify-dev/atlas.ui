import { api } from "./api";

export async function uploadMomentImages(files: File[]): Promise<string[]> {
  const form = new FormData();
  for (const f of files) form.append("files", f);
  const res = await api.post<{ urls: string[] }>("/upload/images", form);
  return res.data.urls;
}

export interface Moment {
  id: string;
  teacherId: string;
  title: string;
  caption?: string | null;
  sectionId?: string | null;
  classLabel?: string | null;
  photoUrls: string[];
  status: string;
  likeCount: number;
  likedByMe: boolean;
  createdAt: string;
  teacher: { id: string; name: string; avatar: string | null };
}

export interface NewMoment {
  title: string;
  caption?: string;
  sectionId?: string;
  classLabel?: string;
  photoUrls: string[];
}

export async function getMoments(params?: { sectionId?: string; teacherId?: string }): Promise<Moment[]> {
  const res = await api.get<Moment[]>("/moments", params as any);
  return res.data ?? [];
}

export async function createMoment(dto: NewMoment): Promise<Moment> {
  const res = await api.post<Moment>("/moments", dto);
  return res.data;
}

export async function toggleMomentLike(id: string): Promise<{ liked: boolean }> {
  const res = await api.post<{ liked: boolean }>(`/moments/${id}/like`);
  return res.data;
}

export async function updateMoment(id: string, dto: { title?: string; caption?: string; photoUrls?: string[] }): Promise<Moment> {
  const res = await api.patch<Moment>(`/moments/${id}`, dto);
  return res.data;
}

export async function deleteMoment(id: string): Promise<void> {
  await api.delete(`/moments/${id}`);
}
