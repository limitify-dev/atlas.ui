export type Role = "admin" | "teacher" | "student" | "parent" | "staff";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl?: string;
  createdAt: string;
}

export interface Student extends Omit<User, "role"> {
  role: "student";
  gradeLevel: number;
  enrolledCourseIds: string[];
  parentId?: string;
}

export interface Teacher extends Omit<User, "role"> {
  role: "teacher";
  subjectIds: string[];
  courseIds: string[];
}

export interface Parent extends Omit<User, "role"> {
  role: "parent";
  studentIds: string[];
}

export interface Staff extends Omit<User, "role"> {
  role: "staff";
  department: string;
}

export interface Course {
  id: string;
  name: string;
  code: string;
  teacherId: string;
  studentIds: string[];
  schedule: string;
  gradeLevel: number;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  courseId: string;
  date: string;
  status: "present" | "absent" | "late" | "excused";
}

export interface Grade {
  id: string;
  studentId: string;
  courseId: string;
  score: number;
  maxScore: number;
  type: "quiz" | "exam" | "assignment" | "project";
  date: string;
}
