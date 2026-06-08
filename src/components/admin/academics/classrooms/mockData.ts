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
  // Nursery
  { id: "cls-n1-a", yearId: "yr-2025-2026", level: "Nursery", grade: "N1", subdivisionType: "Section", subdivision: "A", name: "N1 A", teacher: "Chantal Uwimana" },
  { id: "cls-n1-b", yearId: "yr-2025-2026", level: "Nursery", grade: "N1", subdivisionType: "Section", subdivision: "B", name: "N1 B", teacher: "Vestine Mukamana" },
  { id: "cls-n2-a", yearId: "yr-2025-2026", level: "Nursery", grade: "N2", subdivisionType: "Section", subdivision: "A", name: "N2 A", teacher: "Joselyne Nyiraneza" },
  { id: "cls-n2-b", yearId: "yr-2025-2026", level: "Nursery", grade: "N2", subdivisionType: "Section", subdivision: "B", name: "N2 B", teacher: "Annick Uwera" },
  { id: "cls-n3-a", yearId: "yr-2025-2026", level: "Nursery", grade: "N3", subdivisionType: "Section", subdivision: "A", name: "N3 A", teacher: "Fabiola Ineza" },

  // Primary
  { id: "cls-p1-a", yearId: "yr-2025-2026", level: "Primary", grade: "P1", subdivisionType: "Section", subdivision: "A", name: "P1 A", teacher: "Alice Mukamurenzi" },
  { id: "cls-p1-b", yearId: "yr-2025-2026", level: "Primary", grade: "P1", subdivisionType: "Section", subdivision: "B", name: "P1 B", teacher: "Solange Iradukunda" },
  { id: "cls-p2-a", yearId: "yr-2025-2026", level: "Primary", grade: "P2", subdivisionType: "Section", subdivision: "A", name: "P2 A", teacher: "Patrick Nkundimana" },
  { id: "cls-p2-b", yearId: "yr-2025-2026", level: "Primary", grade: "P2", subdivisionType: "Section", subdivision: "B", name: "P2 B", teacher: "Brigitte Uwingabire" },
  { id: "cls-p3-a", yearId: "yr-2025-2026", level: "Primary", grade: "P3", subdivisionType: "Section", subdivision: "A", name: "P3 A", teacher: "Tharcisse Nzeyimana" },
  { id: "cls-p3-b", yearId: "yr-2025-2026", level: "Primary", grade: "P3", subdivisionType: "Section", subdivision: "B", name: "P3 B", teacher: "Isabelle Mukagatare" },
  { id: "cls-p4-a", yearId: "yr-2025-2026", level: "Primary", grade: "P4", subdivisionType: "Section", subdivision: "A", name: "P4 A", teacher: "Léopold Habimana" },
  { id: "cls-p4-b", yearId: "yr-2025-2026", level: "Primary", grade: "P4", subdivisionType: "Section", subdivision: "B", name: "P4 B", teacher: "Yvette Nizeyimana" },
  { id: "cls-p5-a", yearId: "yr-2025-2026", level: "Primary", grade: "P5", subdivisionType: "Section", subdivision: "A", name: "P5 A", teacher: "Gaspard Ndagijimana" },
  { id: "cls-p5-b", yearId: "yr-2025-2026", level: "Primary", grade: "P5", subdivisionType: "Section", subdivision: "B", name: "P5 B", teacher: "Cécile Uwamahoro" },
  { id: "cls-p6-a", yearId: "yr-2025-2026", level: "Primary", grade: "P6", subdivisionType: "Section", subdivision: "A", name: "P6 A", teacher: "Théophile Nkurunziza" },
  { id: "cls-p6-b", yearId: "yr-2025-2026", level: "Primary", grade: "P6", subdivisionType: "Section", subdivision: "B", name: "P6 B", teacher: "Adélaïde Munyandamutsa" },

  // Lower Secondary (Ordinary Level)
  { id: "cls-s1-a", yearId: "yr-2025-2026", level: "Lower Secondary", grade: "S1", subdivisionType: "Stream", subdivision: "A", name: "S1 A", teacher: "Dieudonné Niyonzima" },
  { id: "cls-s1-b", yearId: "yr-2025-2026", level: "Lower Secondary", grade: "S1", subdivisionType: "Stream", subdivision: "B", name: "S1 B", teacher: "Béatrice Uwimana" },
  { id: "cls-s2-a", yearId: "yr-2025-2026", level: "Lower Secondary", grade: "S2", subdivisionType: "Stream", subdivision: "A", name: "S2 A", teacher: "Faustin Mugabowase" },
  { id: "cls-s2-b", yearId: "yr-2025-2026", level: "Lower Secondary", grade: "S2", subdivisionType: "Stream", subdivision: "B", name: "S2 B", teacher: "Colette Nyirabashyitsi" },
  { id: "cls-s3-a", yearId: "yr-2025-2026", level: "Lower Secondary", grade: "S3", subdivisionType: "Stream", subdivision: "A", name: "S3 A", teacher: "Sandrine Umutoniwase" },
  { id: "cls-s3-b", yearId: "yr-2025-2026", level: "Lower Secondary", grade: "S3", subdivisionType: "Stream", subdivision: "B", name: "S3 B", teacher: "Olivier Nshimiyimana" },

  // Upper Secondary (Advanced Level)
  { id: "cls-s4-mcb", yearId: "yr-2025-2026", level: "Upper Secondary", grade: "S4", subdivisionType: "Combination", subdivision: "MCB", name: "S4 MCB", teacher: "Jean Hakizimana" },
  { id: "cls-s4-pcb", yearId: "yr-2025-2026", level: "Upper Secondary", grade: "S4", subdivisionType: "Combination", subdivision: "PCB", name: "S4 PCB", teacher: "Rosette Mukamuganga" },
  { id: "cls-s4-mpc", yearId: "yr-2025-2026", level: "Upper Secondary", grade: "S4", subdivisionType: "Combination", subdivision: "MPC", name: "S4 MPC", teacher: "Anaclet Niyonsenga" },
  { id: "cls-s4-heg", yearId: "yr-2025-2026", level: "Upper Secondary", grade: "S4", subdivisionType: "Combination", subdivision: "HEG", name: "S4 HEG", teacher: "Félicité Musabyimana" },
  { id: "cls-s5-mcb", yearId: "yr-2025-2026", level: "Upper Secondary", grade: "S5", subdivisionType: "Combination", subdivision: "MCB", name: "S5 MCB", teacher: "Théoneste Habimana" },
  { id: "cls-s5-pcb", yearId: "yr-2025-2026", level: "Upper Secondary", grade: "S5", subdivisionType: "Combination", subdivision: "PCB", name: "S5 PCB", teacher: "Goretti Uwingabire" },
  { id: "cls-s5-mpc", yearId: "yr-2025-2026", level: "Upper Secondary", grade: "S5", subdivisionType: "Combination", subdivision: "MPC", name: "S5 MPC", teacher: "Augustin Nkurikiyimfura" },
  { id: "cls-s5-heg", yearId: "yr-2025-2026", level: "Upper Secondary", grade: "S5", subdivisionType: "Combination", subdivision: "HEG", name: "S5 HEG", teacher: "Marcelline Ingabire" },
  { id: "cls-s6-mcb", yearId: "yr-2025-2026", level: "Upper Secondary", grade: "S6", subdivisionType: "Combination", subdivision: "MCB", name: "S6 MCB", teacher: "Bonaventure Nkurunziza" },
  { id: "cls-s6-pcb", yearId: "yr-2025-2026", level: "Upper Secondary", grade: "S6", subdivisionType: "Combination", subdivision: "PCB", name: "S6 PCB", teacher: "Epiphanie Mukandekezi" },
  { id: "cls-s6-mpc", yearId: "yr-2025-2026", level: "Upper Secondary", grade: "S6", subdivisionType: "Combination", subdivision: "MPC", name: "S6 MPC", teacher: "Sylvestre Nzabonimana" },
  { id: "cls-s6-heg", yearId: "yr-2025-2026", level: "Upper Secondary", grade: "S6", subdivisionType: "Combination", subdivision: "HEG", name: "S6 HEG", teacher: "Consolée Mukazitoni" },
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
