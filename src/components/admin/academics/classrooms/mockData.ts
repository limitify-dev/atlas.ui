export type AcademicYear = { id: string; label: string; archived: boolean };
export type EducationLevelName =
  | "Nursery"
  | "Primary"
  | "Lower Secondary"
  | "Upper Secondary";
export type EducationLevel = { id: string; yearId: string; name: EducationLevelName };
export type Classroom = {
  id: string;
  yearId: string;
  level: EducationLevelName;
  grade: string;
  subdivisionType: "Section" | "Stream" | "Combination";
  subdivision: string;
  name: string;
  teacher: string;
};
export type Student = {
  id: string;
  name: string;
  gender: "Male" | "Female";
  className: string;
  section: string;
  admissionDate: string;
  address: string;
  classroomId: string;
};

export const ACADEMIC_YEARS: AcademicYear[] = [
  { id: "yr-2025-2026", label: "2025-2026", archived: false },
  { id: "yr-2024-2025", label: "2024-2025", archived: true },
];

export const EDUCATION_LEVELS: EducationLevel[] = [
  { id: "lv-nursery", yearId: "yr-2025-2026", name: "Nursery" },
  { id: "lv-primary", yearId: "yr-2025-2026", name: "Primary" },
  { id: "lv-lower", yearId: "yr-2025-2026", name: "Lower Secondary" },
  { id: "lv-upper", yearId: "yr-2025-2026", name: "Upper Secondary" },
];

export const CLASSROOMS: Classroom[] = [
  {
    id: "cls-p1-a",
    yearId: "yr-2025-2026",
    level: "Primary",
    grade: "P1",
    subdivisionType: "Section",
    subdivision: "A",
    name: "P1 A",
    teacher: "Alice Mukamurenzi",
  },
  {
    id: "cls-p2-a",
    yearId: "yr-2025-2026",
    level: "Primary",
    grade: "P2",
    subdivisionType: "Section",
    subdivision: "A",
    name: "P2 A",
    teacher: "Patrick Nkundimana",
  },
  {
    id: "cls-s4-mcb",
    yearId: "yr-2025-2026",
    level: "Upper Secondary",
    grade: "S4",
    subdivisionType: "Combination",
    subdivision: "MCB",
    name: "S4 MCB",
    teacher: "Jean Hakizimana",
  },
];

export const STUDENTS: Student[] = [
  {
    id: "st-1",
    name: "Aline Uwase",
    gender: "Female",
    className: "P1",
    section: "A",
    admissionDate: "05 Sep 2023",
    address: "12 KG 11 Ave, Kigali",
    classroomId: "cls-p1-a",
  },
  {
    id: "st-2",
    name: "Eric Ndayisaba",
    gender: "Male",
    className: "P1",
    section: "A",
    admissionDate: "05 Sep 2023",
    address: "7 KN 5 Rd, Kigali",
    classroomId: "cls-p1-a",
  },
  {
    id: "st-3",
    name: "Diane Ingabire",
    gender: "Female",
    className: "S4",
    section: "MCB",
    admissionDate: "03 Sep 2021",
    address: "2 KK 18 Ave, Kigali",
    classroomId: "cls-s4-mcb",
  },
  {
    id: "st-4",
    name: "Claude Nsengimana",
    gender: "Male",
    className: "P2",
    section: "A",
    admissionDate: "06 Sep 2022",
    address: "18 KG 9 Ave, Kigali",
    classroomId: "cls-p2-a",
  },
];
