import { api } from "./api";

export interface SchoolEvent {
  id: string;
  title: string;
  description?: string | null;
  eventDate: string;
  endDate?: string | null;
  time?: string | null;
  location?: string | null;
  organizer?: string | null;
  category: string;
  gradeTarget?: string | null;
  audience: string;
  thumbnailUrl?: string | null;
  createdAt: string;
}

export interface NewEvent {
  title: string;
  eventDate: string;
  endDate?: string;
  time?: string;
  description?: string;
  location?: string;
  organizer?: string;
  category?: string;
  gradeTarget?: string;
  audience?: string;
  thumbnailUrl?: string;
}

export async function uploadEventThumbnail(file: File): Promise<string> {
  const form = new FormData();
  form.append("files", file);
  const res = await api.post<{ urls: string[] }>("/upload/images", form);
  return res.data.urls[0];
}

export async function getEvents(params?: { from?: string; to?: string; category?: string }): Promise<SchoolEvent[]> {
  const res = await api.get<SchoolEvent[]>("/events", params as any);
  return res.data ?? [];
}

export async function getUpcomingEvents(limit = 20): Promise<SchoolEvent[]> {
  const res = await api.get<SchoolEvent[]>("/events/upcoming", { limit });
  return res.data ?? [];
}

export async function createEvent(event: NewEvent): Promise<SchoolEvent> {
  const res = await api.post<SchoolEvent>("/events", event);
  return res.data;
}

export async function updateEvent(id: string, dto: Partial<NewEvent>): Promise<SchoolEvent> {
  const res = await api.patch<SchoolEvent>(`/events/${id}`, dto);
  return res.data;
}

export async function deleteEvent(id: string): Promise<void> {
  await api.delete(`/events/${id}`);
}
