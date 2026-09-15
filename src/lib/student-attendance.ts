/**
 * Student campus-attendance client — the per-student day cycle, the cohort
 * roster with campus attendance rate, and the full per-student profile
 * (day-by-day trace, day-of-week / weekly patterns, risk signals). Backed by
 * the materialised `student_attendance_days` table.
 *
 * Backend: `/attendance/students/*` (Attendance module, readable by teachers,
 * admins and the Director of Studies).
 */

import { api } from "./api";

export type CampusStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
export type EntryMethod = "CARD" | "DEVICE" | "MANUAL";
export type SchoolProgram = "BOARDING" | "DAY";

export type DayState =
  "FULL" | "LEFT_EARLY" | "LATE_ARRIVAL" | "ABSENT" | "NO_DATA";

export interface CohortRow {
  studentId: string;
  displayId: string;
  name: string;
  section: string | null;
  grade: string | null;
  // Gate-based campus attendance means something different for a boarder
  // (already lives on campus) than a day scholar (the gate tap *is* their
  // attendance signal) — kept per-row so the two are never silently
  // averaged together as if they measured the same thing.
  program: SchoolProgram | null;
  campusRate: number;
  atRisk: boolean;
}

export interface Cohort {
  range: { from: string; to: string; schoolDays: number };
  students: CohortRow[];
}

export type CycleTimelineEvent =
  | {
      kind: "check-in";
      at: string | null;
      method: EntryMethod | null;
      status: CampusStatus;
    }
  | { kind: "check-out"; at: string | null; method: EntryMethod | null };

export interface StudentDay {
  student: {
    id: string;
    displayId: string;
    name: string;
    section: string | null;
    grade: string | null;
  };
  date: string;
  triage: DayState;
  campusStatus: CampusStatus;
  firstInAt: string | null;
  lastOutAt: string | null;
  cycleComplete: boolean;
  timeline: CycleTimelineEvent[];
}

/* ─── full per-student campus profile (trace + signals) ───────────────────── */

export type DailyCampus = "PRESENT" | "LATE" | "ABSENT" | "EXCUSED" | "NONE";

export interface ProfileDay {
  date: string;
  campus: DailyCampus;
  firstInAt: string | null;
  lastOutAt: string | null;
}

export interface StudentProfile {
  student: {
    id: string;
    displayId: string;
    name: string;
    gender: string | null;
    grade: string | null;
    section: string | null;
  };
  range: { from: string; to: string; schoolDays: number };
  campus: {
    rate: number;
    presentDays: number;
    lateDays: number;
    absentDays: number;
    excusedDays: number;
    punctualityRate: number | null;
    avgArrivalMinutes: number | null;
    checkoutRate: number | null;
    cycleCompleteRate: number | null;
    longestPresentStreak: number;
    longestAbsentStreak: number;
    currentAbsenceStreak: number;
  };
  dayOfWeek: Array<{
    dow: number;
    label: string;
    schoolDays: number;
    present: number;
    rate: number;
  }>;
  weekly: Array<{ weekStart: string; campusRate: number }>;
  daily: ProfileDay[];
  signals: {
    chronicAbsence: boolean;
    chronicThresholdPct: number;
    trendDelta: number;
    declining: boolean;
    frequentLate: boolean;
    chronicLeaver: boolean;
  };
}

type Query = Record<string, string | undefined>;

interface RangeParams {
  from?: string;
  to?: string;
  sectionId?: string;
  gradeId?: string;
  program?: SchoolProgram;
}

export async function getCohort(params: RangeParams = {}): Promise<Cohort> {
  const query: Query = {
    from: params.from,
    to: params.to,
    sectionId: params.sectionId,
    gradeId: params.gradeId,
    program: params.program,
  };
  const res = await api.get<Cohort>("/attendance/students/cohort", query, {
    skipClientCache: true,
  });
  return res.data;
}

export async function getStudentDay(
  studentId: string,
  date?: string,
): Promise<StudentDay> {
  const query: Query = { date };
  const res = await api.get<StudentDay>(
    `/attendance/students/${studentId}/day`,
    query,
    { skipClientCache: true },
  );
  return res.data;
}

export async function getStudentProfile(
  studentId: string,
  params: { from?: string; to?: string } = {},
): Promise<StudentProfile> {
  const query: Query = { from: params.from, to: params.to };
  const res = await api.get<StudentProfile>(
    `/attendance/students/${studentId}/profile`,
    query,
    { skipClientCache: true },
  );
  return res.data;
}

/* ─── display helpers ─────────────────────────────────────────────────────── */

export function rateTone(rate: number | null): string {
  if (rate === null) return "text-zinc-400";
  if (rate < 75) return "text-rose-600";
  if (rate < 90) return "text-amber-600";
  return "text-emerald-600";
}

export function fmtTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}
