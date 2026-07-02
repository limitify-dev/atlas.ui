/**
 * Teacher portal API client — data scoped to the currently authenticated teacher.
 */

import { api } from "./api";

export interface TeacherGradeRef {
  id: string;
  name: string;
  code?: string;
}

export interface TeacherSection {
  id: string;
  name: string;
  gradeId: string;
  grade?: TeacherGradeRef | null;
  isPrimary?: boolean;
}

export interface TeacherSubject {
  id: string;
  name: string;
  code: string;
  gradeId: string;
  grade?: TeacherGradeRef | null;
}

export interface MyTeacherProfile {
  id: string;
  teacherId?: string | null;
  firstName: string;
  lastName: string;
  department?: string | null;
  specialization?: string | null;
  email?: string | null;
  sections: TeacherSection[];
  subjects: TeacherSubject[];
}

export async function getMyTeacherProfile(): Promise<MyTeacherProfile> {
  const res = await api.get<MyTeacherProfile>("/teachers/me");
  return res.data;
}
