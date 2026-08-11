/**
 * Consultation configuration + preview API client
 */

import { api } from './api';

export interface ConsultationTeacherOverride {
  teacherId: string;
  location?: string | null;
  durationMinutes?: number | null;
}

export interface ConsultationConfig {
  id: string;
  tenantId: string;
  consultationDate: string;
  startTime: string;
  /** Hard cutoff for the day — the backend refuses to save a config that
   * would run any teacher past this time. */
  endTime: string;
  defaultDurationMinutes: number;
  defaultLocation: string;
  title: string;
  content?: string | null;
  /** Classroom (section) ids this day targets. Empty = every classroom. */
  sectionIds: string[];
  isActive: boolean;
  teacherOverrides: ConsultationTeacherOverride[];
  /** Global break: every teacher pauses and sessions resume afterwards. */
  breakStartTime?: string | null;
  breakDurationMinutes?: number | null;
}

export interface ConsultationSlotPreview {
  studentId: string;
  studentName: string;
  /** Human admission code — disambiguates same-name students in the UI. */
  studentCode: string;
  teacherId: string;
  teacherName: string;
  subject: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  performance: number;
  sectionId: string | null;
  sectionName: string;
}

export interface ConsultationPreview {
  configured: boolean;
  configId?: string;
  date: string | null;
  startTime: string | null;
  endTime?: string | null;
  durationMinutes: number | null;
  location: string | null;
  breakStartTime?: string | null;
  breakDurationMinutes?: number | null;
  items: ConsultationSlotPreview[];
}

export interface ConsultationConfigPayload {
  consultationDate: string;
  startTime: string;
  endTime: string;
  defaultDurationMinutes?: number;
  defaultLocation?: string;
  title?: string;
  content?: string;
  sectionIds?: string[];
  teacherOverrides?: ConsultationTeacherOverride[];
  breakStartTime?: string | null;
  breakDurationMinutes?: number | null;
  makeActive?: boolean;
}

export interface ConsultationCapacityTeacherOverflow {
  teacherId: string;
  teacherName: string;
  finishTime: string;
  overflowMinutes: number;
}

export interface ConsultationCapacityResult {
  fits: boolean;
  overflowingTeachers: ConsultationCapacityTeacherOverflow[];
  maxOverflowMinutes: number;
  studentCount: number;
  teacherCount: number;
  totalSessions: number;
}

export const consultationsApi = {
  /** All consultation days for this tenant, newest date first. */
  listConfigs() {
    return api.get<ConsultationConfig[]>('/academics/consultations/configs');
  },

  createConfig(payload: ConsultationConfigPayload) {
    return api.post<ConsultationConfig>(
      '/academics/consultations/configs',
      payload,
    );
  },

  updateConfig(id: string, payload: ConsultationConfigPayload) {
    return api.patch<ConsultationConfig>(
      `/academics/consultations/configs/${id}`,
      payload,
    );
  },

  activateConfig(id: string) {
    return api.patch<ConsultationConfig>(
      `/academics/consultations/configs/${id}/activate`,
      {},
    );
  },

  deleteConfig(id: string) {
    return api.delete<{ success: boolean }>(
      `/academics/consultations/configs/${id}`,
    );
  },

  /** Generated FIFO queues. Omit configId to preview the active day. */
  getPreview(configId?: string) {
    return api.get<ConsultationPreview>(
      '/academics/consultations/preview',
      configId ? { configId } : undefined,
    );
  },

  /** Dry-run capacity check for a not-yet-saved config — does not persist
   * anything. Used for live "this fits" / "this overflows" feedback while
   * an admin is still picking sections/duration. */
  checkCapacity(payload: ConsultationConfigPayload) {
    return api.post<ConsultationCapacityResult>(
      '/academics/consultations/configs/capacity-check',
      payload,
    );
  },
};
