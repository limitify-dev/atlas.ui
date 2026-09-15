/**
 * Timetable API client — periods (tenant-customizable slots) and entries (lessons).
 */

import { api } from "./api";

export type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

export const WEEK_DAYS: { value: DayOfWeek; label: string; short: string }[] = [
  { value: "MONDAY", label: "Monday", short: "Mon" },
  { value: "TUESDAY", label: "Tuesday", short: "Tue" },
  { value: "WEDNESDAY", label: "Wednesday", short: "Wed" },
  { value: "THURSDAY", label: "Thursday", short: "Thu" },
  { value: "FRIDAY", label: "Friday", short: "Fri" },
];

export interface TimetablePeriod {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  orderIndex: number;
  isBreak: boolean;
}

export interface TimetableEntry {
  id: string;
  sectionId: string;
  periodId: string;
  dayOfWeek: DayOfWeek;
  subjectId?: string | null;
  teacherId?: string | null;
  room?: string | null;
  period?: TimetablePeriod;
  section?: { id: string; name: string; grade?: { id: string; name: string; code?: string } };
  subject?: { id: string; name: string; code: string } | null;
  teacher?: { id: string; firstName: string; lastName: string } | null;
}

export interface NewPeriod {
  label: string;
  startTime: string;
  endTime: string;
  orderIndex: number;
  isBreak?: boolean;
}

// ─── Periods ──────────────────────────────────────────────────────────────────

export async function getPeriods(): Promise<TimetablePeriod[]> {
  const res = await api.get<TimetablePeriod[]>("/timetable/periods");
  return res.data ?? [];
}

export async function bulkSetPeriods(periods: NewPeriod[]): Promise<TimetablePeriod[]> {
  const res = await api.put<TimetablePeriod[]>("/timetable/periods", { periods });
  return res.data ?? [];
}

export async function createPeriod(period: NewPeriod): Promise<TimetablePeriod> {
  const res = await api.post<TimetablePeriod>("/timetable/periods", period);
  return res.data;
}

export async function updatePeriod(
  id: string,
  patch: Partial<Pick<TimetablePeriod, "label" | "startTime" | "endTime" | "orderIndex" | "isBreak">>,
): Promise<TimetablePeriod> {
  const res = await api.patch<TimetablePeriod>(`/timetable/periods/${id}`, patch);
  return res.data;
}

export async function deletePeriod(id: string): Promise<void> {
  await api.delete(`/timetable/periods/${id}`);
}

// ─── Entries ──────────────────────────────────────────────────────────────────

export async function getEntries(params: {
  sectionId?: string;
  teacherId?: string;
}): Promise<TimetableEntry[]> {
  const res = await api.get<TimetableEntry[]>("/timetable/entries", params);
  return res.data ?? [];
}

export async function getMyTimetable(): Promise<TimetableEntry[]> {
  const res = await api.get<TimetableEntry[]>("/timetable/my");
  return res.data ?? [];
}

export async function createEntry(entry: {
  sectionId: string;
  periodId: string;
  dayOfWeek: DayOfWeek;
  subjectId?: string;
  teacherId?: string;
  room?: string;
}): Promise<TimetableEntry> {
  const res = await api.post<TimetableEntry>("/timetable/entries", entry);
  return res.data;
}

export async function updateEntry(
  id: string,
  patch: {
    subjectId?: string | null;
    teacherId?: string | null;
    room?: string | null;
    periodId?: string;
    dayOfWeek?: DayOfWeek;
  },
): Promise<TimetableEntry> {
  const res = await api.patch<TimetableEntry>(`/timetable/entries/${id}`, patch);
  return res.data;
}

export async function deleteEntry(id: string): Promise<void> {
  await api.delete(`/timetable/entries/${id}`);
}
