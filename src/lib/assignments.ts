/**
 * Assignment API client
 */

import { api } from './api';

export type AssignmentType = 'HOMEWORK' | 'CLASSWORK' | 'QUIZ' | 'TEST' | 'PROJECT' | 'EXAM';

export interface Assignment {
  id: string;
  title: string;
  description?: string;
  type: AssignmentType;
  dueDate: string;
  maxScore?: number;
  status: 'DRAFT' | 'PUBLISHED';
  subjectId?: string;
  gradeId?: string;
  sectionId?: string;
  term?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssignmentResult {
  id: string;
  assignmentId: string;
  studentId: string;
  score?: number;
  remarks?: string;
  status: 'PENDING' | 'GRADED' | 'MISSING';
  submittedAt?: string;
  gradedAt?: string;
}

export interface StudentGrade {
  id: string;
  studentId: string;
  subjectId: string;
  term: string;
  percentage: number;
  comment?: string;
  gradedBy: string;
}

export interface AssessmentPeriod {
  id: string;
  name: string;
  term: string;
}

/**
 * Fetch assignments for a classroom (section)
 */
export async function getAssignments(sectionId: string, subjectId?: string): Promise<Assignment[]> {
  const res = await api.get<Assignment[]>('/academics/assignments', { sectionId, subjectId });
  return res.data || [];
}

/**
 * Create a new assignment
 */
export async function createAssignment(payload: {
  title: string;
  description?: string;
  type: AssignmentType;
  dueDate: string;
  maxScore?: number;
  subjectId: string;
  sectionId: string;
  term?: string;
  status?: 'DRAFT' | 'PUBLISHED';
}): Promise<Assignment> {
  const res = await api.post<Assignment>('/academics/assignments', payload);
  return res.data;
}

/**
 * Update an existing assignment
 */
export async function updateAssignment(id: string, payload: {
  title?: string;
  type?: AssignmentType;
  dueDate?: string;
  maxScore?: number;
  status?: 'DRAFT' | 'PUBLISHED';
}): Promise<Assignment> {
  const res = await api.patch<Assignment>(`/academics/assignments/${id}`, payload);
  return res.data;
}

/**
 * Fetch grade sheet for a classroom and assessment period
 */
export async function getGradeSheet(sectionId: string, subjectId: string, term?: string): Promise<StudentGrade[]> {
  const res = await api.get<StudentGrade[]>('/academics/grades', { sectionId, subjectId, term });
  return res.data || [];
}

/**
 * Post grades for assessment period
 */
export async function postGrades(grades: { studentId: string; percentage: number; comment?: string }[]): Promise<StudentGrade[]> {
  const res = await api.post<StudentGrade[]>('/academics/grades', { grades });
  return res.data || [];
}