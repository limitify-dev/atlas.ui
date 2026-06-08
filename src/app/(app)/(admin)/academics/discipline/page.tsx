"use client";

import { Fragment, useMemo, useState } from "react";
import {
  BookOpen,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Download,
  Gift,
  Pencil,
  Plus,
  Printer,
  Save,
  Search,
  Shield,
  Trash2,
  Users,
  X,
  ArrowLeft,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import {
  CLASSROOMS,
  type Classroom,
  type EducationLevelName,
} from "@/components/admin/academics/classrooms/mockData";

// ─── Types ───────────────────────────────────────────────────────────────────

type RubricCategory = "Misconduct" | "Academic" | "Reward";

type RubricItem = {
  id: string;
  name: string;
  description: string;
  points: number;
  category: RubricCategory;
};

type BehaviourIncident = {
  id: string;
  studentId: string;
  classroomId: string;
  rubricItemId: string | null;
  points: number;
  date: string;
  notes?: string;
  reportedBy: string;
};

type PermissionType =
  | "Early exit"
  | "Late arrival"
  | "Absent period"
  | "Medical"
  | "School trip";
type PermissionStatus = "Pending" | "Approved" | "Denied";

type PermissionRequest = {
  id: string;
  studentId: string;
  studentName: string;
  classroomId: string;
  classroomName: string;
  type: PermissionType;
  date: string;
  reason: string;
  status: PermissionStatus;
  approvedBy?: string;
  notes?: string;
};

type RosterStudent = { id: string; name: string };

// ─── Mock data ────────────────────────────────────────────────────────────────

const CLASSROOM_ROSTER: Record<string, RosterStudent[]> = {
  "cls-p1-a": [
    { id: "st-p1a-01", name: "Aline Uwase" },
    { id: "st-p1a-02", name: "Eric Ndayisaba" },
    { id: "st-p1a-03", name: "Josiane Mukamana" },
    { id: "st-p1a-04", name: "Innocent Habimana" },
    { id: "st-p1a-05", name: "Clarisse Uwineza" },
  ],
  "cls-p2-a": [
    { id: "st-p2a-01", name: "Gisèle Uwera" },
    { id: "st-p2a-02", name: "Claude Nsengimana" },
    { id: "st-p2a-03", name: "Freddy Nkurunziza" },
    { id: "st-p2a-04", name: "Patience Uwimana" },
  ],
  "cls-s3-a": [
    { id: "st-s3a-01", name: "Yvan Mugabo" },
    { id: "st-s3a-02", name: "Thierry Nzeyimana" },
    { id: "st-s3a-03", name: "Sandrine Umubyeyi" },
    { id: "st-s3a-04", name: "Kevin Nkurunziza" },
  ],
  "cls-s3-b": [
    { id: "st-s3b-01", name: "Olivier Habimana" },
    { id: "st-s3b-02", name: "Marthe Ingabire" },
    { id: "st-s3b-03", name: "Pascal Ndayisenga" },
  ],
  "cls-s4-mcb": [
    { id: "st-s4mcb-01", name: "Diane Ingabire" },
    { id: "st-s4mcb-02", name: "Frank Nzabonimana" },
    { id: "st-s4mcb-03", name: "Cécile Mukamuganga" },
    { id: "st-s4mcb-04", name: "Alexis Nkurikiyimfura" },
  ],
};

const INITIAL_RUBRIC: RubricItem[] = [
  {
    id: "r1",
    name: "Late arrival",
    description: "Arriving after bell without a valid excuse",
    points: -2,
    category: "Misconduct",
  },
  {
    id: "r2",
    name: "Class disruption",
    description: "Interrupting lessons or disturbing other students",
    points: -5,
    category: "Misconduct",
  },
  {
    id: "r3",
    name: "Phone use in class",
    description: "Unauthorized mobile device use during lessons",
    points: -3,
    category: "Misconduct",
  },
  {
    id: "r4",
    name: "Missing prep/study",
    description: "Absent from supervised study without reason",
    points: -5,
    category: "Misconduct",
  },
  {
    id: "r5",
    name: "Fighting",
    description: "Physical altercation with another student",
    points: -15,
    category: "Misconduct",
  },
  {
    id: "r6",
    name: "Academic dishonesty",
    description: "Cheating in tests or exams",
    points: -10,
    category: "Academic",
  },
  {
    id: "r7",
    name: "Incomplete homework",
    description: "Repeatedly failing to submit assignments",
    points: -3,
    category: "Academic",
  },
  {
    id: "r8",
    name: "Good behaviour",
    description: "Exceptional conduct recognised by a teacher",
    points: 5,
    category: "Reward",
  },
  {
    id: "r9",
    name: "Academic excellence",
    description: "Top performance in an assessment",
    points: 10,
    category: "Reward",
  },
  {
    id: "r10",
    name: "Community service",
    description: "Voluntary participation in school service",
    points: 8,
    category: "Reward",
  },
];

const SEED_INCIDENTS: BehaviourIncident[] = [
  {
    id: "i1",
    studentId: "st-p1a-01",
    classroomId: "cls-p1-a",
    rubricItemId: "r1",
    points: -2,
    date: "2026-05-10",
    notes: "Arrived 15 min late",
    reportedBy: "Alice Mukamurenzi",
  },
  {
    id: "i2",
    studentId: "st-p1a-02",
    classroomId: "cls-p1-a",
    rubricItemId: "r2",
    points: -5,
    date: "2026-05-12",
    notes: "Shouting during math class",
    reportedBy: "Alice Mukamurenzi",
  },
  {
    id: "i3",
    studentId: "st-p1a-02",
    classroomId: "cls-p1-a",
    rubricItemId: "r1",
    points: -2,
    date: "2026-05-13",
    reportedBy: "Alice Mukamurenzi",
  },
  {
    id: "i4",
    studentId: "st-p1a-03",
    classroomId: "cls-p1-a",
    rubricItemId: "r8",
    points: 5,
    date: "2026-05-11",
    notes: "Helped classmates in group work",
    reportedBy: "Alice Mukamurenzi",
  },
  {
    id: "i5",
    studentId: "st-p1a-04",
    classroomId: "cls-p1-a",
    rubricItemId: "r7",
    points: -3,
    date: "2026-05-09",
    reportedBy: "Alice Mukamurenzi",
  },
  {
    id: "i6",
    studentId: "st-p1a-04",
    classroomId: "cls-p1-a",
    rubricItemId: "r1",
    points: -2,
    date: "2026-05-14",
    reportedBy: "Alice Mukamurenzi",
  },
  {
    id: "i7",
    studentId: "st-p1a-05",
    classroomId: "cls-p1-a",
    rubricItemId: "r9",
    points: 10,
    date: "2026-05-08",
    notes: "First in class exam",
    reportedBy: "Alice Mukamurenzi",
  },
  {
    id: "i8",
    studentId: "st-s4mcb-01",
    classroomId: "cls-s4-mcb",
    rubricItemId: "r6",
    points: -10,
    date: "2026-05-07",
    notes: "Phone found during test",
    reportedBy: "Jean Hakizimana",
  },
  {
    id: "i9",
    studentId: "st-s4mcb-02",
    classroomId: "cls-s4-mcb",
    rubricItemId: "r10",
    points: 8,
    date: "2026-05-10",
    reportedBy: "Jean Hakizimana",
  },
  {
    id: "i10",
    studentId: "st-s4mcb-03",
    classroomId: "cls-s4-mcb",
    rubricItemId: "r2",
    points: -5,
    date: "2026-05-13",
    reportedBy: "Jean Hakizimana",
  },
  {
    id: "i11",
    studentId: "st-s4mcb-04",
    classroomId: "cls-s4-mcb",
    rubricItemId: "r3",
    points: -3,
    date: "2026-05-12",
    notes: "Phone confiscated in Biology",
    reportedBy: "Jean Hakizimana",
  },
  {
    id: "i12",
    studentId: "st-s3a-01",
    classroomId: "cls-s3-a",
    rubricItemId: "r8",
    points: 5,
    date: "2026-05-11",
    reportedBy: "Sandrine Umutoniwase",
  },
  {
    id: "i13",
    studentId: "st-s3a-02",
    classroomId: "cls-s3-a",
    rubricItemId: "r4",
    points: -5,
    date: "2026-05-10",
    reportedBy: "Sandrine Umutoniwase",
  },
  {
    id: "i14",
    studentId: "st-s3a-02",
    classroomId: "cls-s3-a",
    rubricItemId: "r2",
    points: -5,
    date: "2026-05-13",
    reportedBy: "Sandrine Umutoniwase",
  },
  {
    id: "i15",
    studentId: "st-s3a-03",
    classroomId: "cls-s3-a",
    rubricItemId: "r1",
    points: -2,
    date: "2026-05-14",
    reportedBy: "Sandrine Umutoniwase",
  },
];

const SEED_PERMISSIONS: PermissionRequest[] = [
  {
    id: "p1",
    studentId: "st-p1a-02",
    studentName: "Eric Ndayisaba",
    classroomId: "cls-p1-a",
    classroomName: "P1 A",
    type: "Early exit",
    date: "2026-05-14",
    reason: "Doctor's appointment at 14:00",
    status: "Approved",
    approvedBy: "Mrs. Uwimana",
  },
  {
    id: "p2",
    studentId: "st-s4mcb-01",
    studentName: "Diane Ingabire",
    classroomId: "cls-s4-mcb",
    classroomName: "S4 MCB",
    type: "Medical",
    date: "2026-05-13",
    reason: "Allergic reaction, needs school nurse",
    status: "Approved",
    approvedBy: "Mr. Habimana",
  },
  {
    id: "p3",
    studentId: "st-s3a-02",
    studentName: "Thierry Nzeyimana",
    classroomId: "cls-s3-a",
    classroomName: "S3 A",
    type: "Late arrival",
    date: "2026-05-15",
    reason: "Parent vehicle breakdown",
    status: "Pending",
  },
  {
    id: "p4",
    studentId: "st-p1a-04",
    studentName: "Innocent Habimana",
    classroomId: "cls-p1-a",
    classroomName: "P1 A",
    type: "Absent period",
    date: "2026-05-15",
    reason: "National youth competition",
    status: "Approved",
    approvedBy: "Mrs. Uwimana",
  },
  {
    id: "p5",
    studentId: "st-s4mcb-04",
    studentName: "Alexis Nkurikiyimfura",
    classroomId: "cls-s4-mcb",
    classroomName: "S4 MCB",
    type: "School trip",
    date: "2026-05-20",
    reason: "Science museum visit (pre-approved by HOD)",
    status: "Pending",
  },
  {
    id: "p6",
    studentId: "st-s3a-04",
    studentName: "Kevin Nkurunziza",
    classroomId: "cls-s3-a",
    classroomName: "S3 A",
    type: "Early exit",
    date: "2026-05-12",
    reason: "Family emergency",
    status: "Denied",
    notes: "Insufficient documentation",
  },
];

// ─── Constants ────────────────────────────────────────────────────────────────

const LEVEL_ORDER: EducationLevelName[] = [
  "Nursery",
  "Primary",
  "Lower Secondary",
  "Upper Secondary",
];

const LEVEL_LABELS: Record<EducationLevelName, string> = {
  Nursery: "Nursery",
  Primary: "Primary",
  "Lower Secondary": "Ordinary Level",
  "Upper Secondary": "Advanced Level",
};

const CATEGORY_CONFIG: Record<
  RubricCategory,
  {
    icon: React.ElementType;
    textColor: string;
    bgColor: string;
    borderColor: string;
  }
> = {
  Misconduct: {
    icon: AlertTriangle,
    textColor: "text-rose-700",
    bgColor: "bg-rose-50",
    borderColor: "border-rose-200",
  },
  Academic: {
    icon: BookOpen,
    textColor: "text-amber-700",
    bgColor: "bg-amber-50",
    borderColor: "border-amber-200",
  },
  Reward: {
    icon: Gift,
    textColor: "text-emerald-700",
    bgColor: "bg-emerald-50",
    borderColor: "border-emerald-200",
  },
};

const BASELINE = 100;

const PERMISSION_TYPES: PermissionType[] = [
  "Early exit",
  "Late arrival",
  "Absent period",
  "Medical",
  "School trip",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function behaviourStatus(pts: number): { label: string; classes: string } {
  if (pts >= 95)
    return {
      label: "Excellent",
      classes: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  if (pts >= 80)
    return {
      label: "Good",
      classes: "border-green-200 bg-green-50 text-green-700",
    };
  if (pts >= 60)
    return {
      label: "Warning",
      classes: "border-amber-200 bg-amber-50 text-amber-700",
    };
  return {
    label: "Serious",
    classes: "border-rose-200 bg-rose-50 text-rose-700",
  };
}

function permStatusClasses(s: PermissionStatus) {
  if (s === "Approved")
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (s === "Denied") return "border-rose-200 bg-rose-50 text-rose-700";
  return "border-amber-200 bg-amber-50 text-amber-700";
}

function fmtDate(d: string) {
  return new Date(`${d}T00:00:00`).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function PillButton({
  label,
  sublabel,
  active,
  onClick,
}: {
  label: string;
  sublabel?: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex flex-col items-center rounded-xl border px-3.5 py-2 body-font text-sm font-semibold transition-colors focus:outline-none ${
        active
          ? "border-[#427AB5] bg-[#427AB5] text-white"
          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
      }`}
    >
      <span>{label}</span>
      {sublabel && (
        <span
          className={`text-[10px] font-normal mt-0.5 ${active ? "text-zinc-300" : "text-zinc-400"}`}
        >
          {sublabel}
        </span>
      )}
    </button>
  );
}

function SelectorRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="body-font text-xs text-zinc-400 whitespace-nowrap pt-2.5 w-16 shrink-0 text-right">
        {label}
      </span>
      <ChevronRight size={13} className="text-zinc-300 mt-2.5 shrink-0" />
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function PointsBar({ pts }: { pts: number }) {
  const pct = Math.min(Math.max(pts, 0), 100);
  const color =
    pts >= 95
      ? "bg-emerald-500"
      : pts >= 80
        ? "bg-green-500"
        : pts >= 60
          ? "bg-amber-500"
          : "bg-rose-500";
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-20 bg-zinc-100 rounded-full h-1.5 shrink-0">
        <div
          className={`h-1.5 rounded-full ${color} transition-all`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="body-font text-xs font-bold text-zinc-700">
        {pts} pts
      </span>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AcademicsDisciplinePage() {
  const [activeTab, setActiveTab] = useState<"behaviour" | "permissions">(
    "behaviour",
  );

  // Classroom selector
  const [selectedLevel, setSelectedLevel] = useState<EducationLevelName | null>(
    null,
  );
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const [selectedClassroomId, setSelectedClassroomId] = useState<string>("");

  // Rubric
  const [rubric, setRubric] = useState<RubricItem[]>(INITIAL_RUBRIC);
  const [editingRubric, setEditingRubric] = useState(false);
  const [draftRubric, setDraftRubric] = useState<RubricItem[]>([]);
  const [view, setView] = useState<"main" | "rubric">("main");

  // Incidents
  const [incidents, setIncidents] =
    useState<BehaviourIncident[]>(SEED_INCIDENTS);
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(
    null,
  );
  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const [incDraft, setIncDraft] = useState({
    studentId: "",
    rubricItemId: "",
    date: "2026-05-15",
    notes: "",
    reportedBy: "",
  });

  // Permissions
  const [permissions, setPermissions] =
    useState<PermissionRequest[]>(SEED_PERMISSIONS);
  const [showPermForm, setShowPermForm] = useState(false);
  const [permStatusFilter, setPermStatusFilter] = useState<
    "All" | PermissionStatus
  >("All");
  const [permSearchQuery, setPermSearchQuery] = useState("");
  const [permDraft, setPermDraft] = useState({
    studentName: "",
    classroomId: "",
    type: "Early exit" as PermissionType,
    date: "2026-05-15",
    reason: "",
  });

  // Search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchExpandedId, setSearchExpandedId] = useState<string | null>(null);

  // ── Classroom selector ───────────────────────────────────────────────────
  const availableLevels = useMemo(() => {
    const s = new Set(CLASSROOMS.map((c) => c.level));
    return LEVEL_ORDER.filter((l) => s.has(l));
  }, []);

  const gradesForLevel = useMemo<string[]>(() => {
    if (!selectedLevel) return [];
    return [
      ...new Set(
        CLASSROOMS.filter((c) => c.level === selectedLevel).map((c) => c.grade),
      ),
    ].sort();
  }, [selectedLevel]);

  const classroomsForGrade = useMemo<Classroom[]>(() => {
    if (!selectedLevel || !selectedGrade) return [];
    return CLASSROOMS.filter(
      (c) => c.level === selectedLevel && c.grade === selectedGrade,
    );
  }, [selectedLevel, selectedGrade]);

  const selectedClassroomObj = CLASSROOMS.find(
    (c) => c.id === selectedClassroomId,
  );
  const roster = CLASSROOM_ROSTER[selectedClassroomId] ?? [];
  const rosterClassrooms = CLASSROOMS.filter((c) => CLASSROOM_ROSTER[c.id]);

  function handleLevelSelect(level: EducationLevelName) {
    if (selectedLevel === level) return;
    setSelectedLevel(level);
    setSelectedGrade(null);
    setSelectedClassroomId("");
  }
  function handleGradeSelect(grade: string) {
    if (selectedGrade === grade) return;
    setSelectedGrade(grade);
    setSelectedClassroomId("");
    const rooms = CLASSROOMS.filter(
      (c) => c.level === selectedLevel && c.grade === grade,
    );
    if (rooms.length === 1) setSelectedClassroomId(rooms[0].id);
  }
  function clearSelection() {
    setSelectedLevel(null);
    setSelectedGrade(null);
    setSelectedClassroomId("");
  }

  // ── Behaviour derived ────────────────────────────────────────────────────
  const studentData = useMemo(
    () =>
      roster.map((student) => {
        const sInc = incidents.filter(
          (i) =>
            i.classroomId === selectedClassroomId && i.studentId === student.id,
        );
        const pts = BASELINE + sInc.reduce((s, i) => s + i.points, 0);
        return { student, pts, incidents: sInc };
      }),
    [roster, incidents, selectedClassroomId],
  );

  const bSummary = useMemo(() => {
    const avg = studentData.length
      ? Math.round(
          studentData.reduce((s, d) => s + d.pts, 0) / studentData.length,
        )
      : 0;
    return {
      total: studentData.length,
      avg,
      warnings: studentData.filter((d) => d.pts >= 60 && d.pts < 80).length,
      serious: studentData.filter((d) => d.pts < 60).length,
    };
  }, [studentData]);

  // ── Global student search ────────────────────────────────────────────────
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: {
      student: RosterStudent;
      classroomId: string;
      classroomName: string;
      pts: number;
      incidents: BehaviourIncident[];
    }[] = [];
    for (const [clsId, students] of Object.entries(CLASSROOM_ROSTER)) {
      const cls = CLASSROOMS.find((c) => c.id === clsId);
      for (const student of students) {
        if (
          !student.name.toLowerCase().includes(q) &&
          !student.id.toLowerCase().includes(q)
        )
          continue;
        const sInc = incidents.filter(
          (i) => i.classroomId === clsId && i.studentId === student.id,
        );
        const pts = BASELINE + sInc.reduce((s, i) => s + i.points, 0);
        results.push({
          student,
          classroomId: clsId,
          classroomName: cls?.name ?? clsId,
          pts,
          incidents: sInc,
        });
      }
    }
    return results;
  }, [searchQuery, incidents]);

  // ── Rubric handlers ──────────────────────────────────────────────────────
  function startEdit() {
    setDraftRubric(rubric.map((r) => ({ ...r })));
    setEditingRubric(true);
  }
  function saveRubric() {
    setRubric(draftRubric.filter((r) => r.name.trim()));
    setEditingRubric(false);
  }
  function updateDraft(
    id: string,
    field: keyof RubricItem,
    val: string | number,
  ) {
    setDraftRubric((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: val } : r)),
    );
  }
  function addRule() {
    setDraftRubric((prev) => [
      ...prev,
      {
        id: `r-${Date.now()}`,
        name: "",
        description: "",
        points: -1,
        category: "Misconduct",
      },
    ]);
  }
  function removeRule(id: string) {
    setDraftRubric((prev) => prev.filter((r) => r.id !== id));
  }

  // ── Incident handlers ────────────────────────────────────────────────────
  function logIncident() {
    const rule = rubric.find((r) => r.id === incDraft.rubricItemId);
    if (!incDraft.studentId || !rule) return;
    setIncidents((prev) => [
      {
        id: `i-${Date.now()}`,
        studentId: incDraft.studentId,
        classroomId: selectedClassroomId,
        rubricItemId: rule.id,
        points: rule.points,
        date: incDraft.date,
        notes: incDraft.notes || undefined,
        reportedBy:
          incDraft.reportedBy || selectedClassroomObj?.teacher || "Staff",
      },
      ...prev,
    ]);
    setIncDraft({
      studentId: "",
      rubricItemId: "",
      date: "2026-05-15",
      notes: "",
      reportedBy: "",
    });
    setShowIncidentForm(false);
  }

  // ── Permission handlers ──────────────────────────────────────────────────
  function approvePermission(id: string) {
    setPermissions((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status: "Approved", approvedBy: "Admin" } : p,
      ),
    );
  }
  function denyPermission(id: string) {
    setPermissions((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: "Denied" } : p)),
    );
  }
  function logPermission() {
    if (!permDraft.studentName || !permDraft.reason) return;
    const cls = CLASSROOMS.find((c) => c.id === permDraft.classroomId);
    setPermissions((prev) => [
      {
        id: `p-${Date.now()}`,
        studentId: `st-new-${Date.now()}`,
        studentName: permDraft.studentName,
        classroomId: permDraft.classroomId,
        classroomName: cls?.name ?? "—",
        type: permDraft.type,
        date: permDraft.date,
        reason: permDraft.reason,
        status: "Pending",
      },
      ...prev,
    ]);
    setPermDraft({
      studentName: "",
      classroomId: "",
      type: "Early exit",
      date: "2026-05-15",
      reason: "",
    });
    setShowPermForm(false);
  }

  const filteredPermissions = useMemo(() => {
    let list = permissions;
    if (permStatusFilter !== "All")
      list = list.filter((p) => p.status === permStatusFilter);
    if (selectedClassroomId)
      list = list.filter((p) => p.classroomId === selectedClassroomId);
    if (permSearchQuery.trim())
      list = list.filter((p) =>
        p.studentName
          .toLowerCase()
          .includes(permSearchQuery.trim().toLowerCase()),
      );
    return list;
  }, [permissions, permStatusFilter, selectedClassroomId, permSearchQuery]);

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">
      {view === "rubric" ? (
        <>
          {/* ── Rubric screen ─────────────────────────────────────────── */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                setView("main");
                setEditingRubric(false);
              }}
              className="inline-flex items-center gap-1.5 body-font text-sm font-semibold text-zinc-500 hover:text-[#1A1020] transition-colors"
            >
              <ArrowLeft size={15} /> Back to Discipline & Permissions
            </button>
            <div className="flex items-center gap-2">
              {!editingRubric ? (
                <button
                  onClick={startEdit}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                >
                  <Pencil size={12} /> Edit Rubric
                </button>
              ) : (
                <>
                  <button
                    onClick={() => setEditingRubric(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50"
                  >
                    <X size={12} /> Cancel
                  </button>
                  <button
                    onClick={saveRubric}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1A1020] bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    <Save size={12} /> Save
                  </button>
                </>
              )}
            </div>
          </div>

          <div>
            <p className="atlas-font text-xl font-black text-[#1A1020]">
              Sanctions Rubric
            </p>
            <p className="body-font text-xs text-zinc-500 mt-1">
              {rubric.length} rules · Students start at {BASELINE} pts each term
            </p>
          </div>

          <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
            {!editingRubric ? (
              <div className="overflow-x-auto">
                <table className="w-full body-font text-sm text-left">
                  <thead>
                    <tr className="border-b border-zinc-200 text-zinc-400">
                      <th className="pb-3 pr-6 font-medium w-32">Category</th>
                      <th className="pb-3 pr-6 font-medium w-48">Rule</th>
                      <th className="pb-3 pr-6 font-medium">Description</th>
                      <th className="pb-3 font-medium w-16 text-right">
                        Points
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(
                      ["Misconduct", "Academic", "Reward"] as RubricCategory[]
                    ).flatMap((cat) => {
                      const cfg = CATEGORY_CONFIG[cat];
                      const Icon = cfg.icon;
                      const items = rubric.filter((r) => r.category === cat);
                      return items.map((item, i) => (
                        <tr
                          key={item.id}
                          className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors"
                        >
                          {i === 0 ? (
                            <td
                              rowSpan={items.length}
                              className="pr-6 py-3 align-middle"
                            >
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${cfg.textColor} ${cfg.bgColor} ${cfg.borderColor}`}
                              >
                                <Icon size={11} />
                                {cat}
                              </span>
                            </td>
                          ) : null}
                          <td className="pr-6 py-3 font-semibold text-[#1A1020]">
                            {item.name}
                          </td>
                          <td className="pr-6 py-3 text-zinc-500 text-xs leading-relaxed">
                            {item.description}
                          </td>
                          <td
                            className={`py-3 text-right font-bold ${item.points > 0 ? "text-emerald-600" : "text-rose-600"}`}
                          >
                            {item.points > 0 ? "+" : ""}
                            {item.points}
                          </td>
                        </tr>
                      ));
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full body-font text-sm text-left">
                  <thead>
                    <tr className="border-b border-zinc-200 text-zinc-400">
                      <th className="pb-3 pr-3 font-medium w-32">Category</th>
                      <th className="pb-3 pr-3 font-medium w-44">Rule Name</th>
                      <th className="pb-3 pr-3 font-medium">Description</th>
                      <th className="pb-3 pr-3 font-medium w-24">Points</th>
                      <th className="pb-3 w-6" />
                    </tr>
                  </thead>
                  <tbody>
                    {draftRubric.map((item) => (
                      <tr key={item.id} className="border-t border-zinc-100">
                        <td className="py-2 pr-3">
                          <select
                            value={item.category}
                            onChange={(e) =>
                              updateDraft(item.id, "category", e.target.value)
                            }
                            className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs outline-none text-zinc-700"
                          >
                            <option>Misconduct</option>
                            <option>Academic</option>
                            <option>Reward</option>
                          </select>
                        </td>
                        <td className="py-2 pr-3">
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) =>
                              updateDraft(item.id, "name", e.target.value)
                            }
                            placeholder="Rule name"
                            className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs outline-none text-zinc-700 placeholder-zinc-300"
                          />
                        </td>
                        <td className="py-2 pr-3">
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) =>
                              updateDraft(
                                item.id,
                                "description",
                                e.target.value,
                              )
                            }
                            placeholder="Short description"
                            className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs outline-none text-zinc-700 placeholder-zinc-300"
                          />
                        </td>
                        <td className="py-2 pr-3">
                          <input
                            type="number"
                            value={item.points}
                            onChange={(e) =>
                              updateDraft(
                                item.id,
                                "points",
                                parseInt(e.target.value) || 0,
                              )
                            }
                            className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs outline-none text-zinc-700"
                          />
                        </td>
                        <td className="py-2">
                          <button
                            onClick={() => removeRule(item.id)}
                            className="text-zinc-300 hover:text-rose-500 transition-colors"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button
                  onClick={addRule}
                  className="mt-4 inline-flex items-center gap-1.5 body-font text-xs text-zinc-500 hover:text-zinc-700 border border-dashed border-zinc-300 rounded-lg px-3 py-2 w-full justify-center"
                >
                  <Plus size={11} /> Add rule
                </button>
              </div>
            )}
          </SketchCard>
        </>
      ) : (
        <>
          <AcademicsSectionHeader
            title="Discipline & Permissions"
            subtitle="Behaviour points, incident tracking, and student permission requests."
            breadcrumbs={["Academics", "Discipline & Permissions"]}
            actions={
              <>
                <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
                  <Download size={13} /> Export
                </button>
                <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
                  <Printer size={13} /> Print
                </button>
              </>
            }
          />

          {/* Tab switcher */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
              {(["behaviour", "permissions"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 body-font text-sm font-semibold transition-colors ${
                    activeTab === tab
                      ? "bg-[#427AB5] text-white"
                      : "bg-white text-zinc-500 hover:bg-zinc-50"
                  }`}
                >
                  {tab === "behaviour" ? "Behaviour Points" : "Permissions"}
                </button>
              ))}
            </div>
            {activeTab === "behaviour" && (
              <button
                onClick={() => {
                  setView("rubric");
                  setEditingRubric(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
              >
                <Shield size={13} /> Sanctions Rubric
              </button>
            )}
          </div>

          {/* ══════════════════════════════════════ BEHAVIOUR TAB ══ */}
          {activeTab === "behaviour" && (
            <div className="space-y-5">
              {/* Global student search */}
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchExpandedId(null);
                  }}
                  placeholder="Search student by name or ID across all classes…"
                  className="w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-10 py-2.5 body-font text-sm outline-none text-zinc-700 placeholder-zinc-400 focus:border-zinc-400"
                />
                {searchQuery && (
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setSearchExpandedId(null);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* Search results */}
              {searchQuery.trim() && (
                <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                  <p className="body-font text-xs text-zinc-500 mb-3">
                    {searchResults.length === 0
                      ? `No students found for "${searchQuery}"`
                      : `${searchResults.length} student${searchResults.length > 1 ? "s" : ""} found`}
                  </p>
                  {searchResults.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full body-font text-sm text-left">
                        <thead>
                          <tr className="text-zinc-400">
                            <th className="px-4 py-2.5 font-medium w-28">
                              Student ID
                            </th>
                            <th className="px-4 py-2.5 font-medium">Name</th>
                            <th className="px-4 py-2.5 font-medium">
                              Classroom
                            </th>
                            <th className="px-4 py-2.5 font-medium w-44">
                              Points
                            </th>
                            <th className="px-4 py-2.5 font-medium w-20 text-center">
                              Incidents
                            </th>
                            <th className="px-4 py-2.5 font-medium">Status</th>
                            <th className="px-4 py-2.5 w-6" />
                          </tr>
                        </thead>
                        <tbody>
                          {searchResults.map(
                            ({
                              student,
                              classroomName,
                              pts,
                              incidents: sInc,
                            }) => {
                              const status = behaviourStatus(pts);
                              const isExp = searchExpandedId === student.id;
                              return (
                                <Fragment key={student.id}>
                                  <tr
                                    className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors cursor-pointer"
                                    onClick={() =>
                                      setSearchExpandedId(
                                        isExp ? null : student.id,
                                      )
                                    }
                                  >
                                    <td className="px-4 py-3 text-zinc-400 text-xs font-mono">
                                      {student.id}
                                    </td>
                                    <td className="px-4 py-3 font-semibold text-[#1A1020]">
                                      {student.name}
                                    </td>
                                    <td className="px-4 py-3 text-zinc-500">
                                      {classroomName}
                                    </td>
                                    <td className="px-4 py-3">
                                      <PointsBar pts={pts} />
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                      <span className="body-font text-xs font-semibold text-zinc-600">
                                        {sInc.length}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3">
                                      <span
                                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${status.classes}`}
                                      >
                                        {status.label}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-zinc-400">
                                      {isExp ? (
                                        <ChevronUp size={13} />
                                      ) : (
                                        <ChevronDown size={13} />
                                      )}
                                    </td>
                                  </tr>
                                  {isExp && (
                                    <tr className="bg-zinc-50/70 border-t border-zinc-100">
                                      <td colSpan={7} className="px-6 py-3">
                                        {sInc.length === 0 ? (
                                          <p className="body-font text-xs text-zinc-400 italic py-1">
                                            No incidents recorded.
                                          </p>
                                        ) : (
                                          <table className="w-full body-font text-xs text-left">
                                            <thead>
                                              <tr className="text-zinc-400">
                                                <th className="pr-6 py-1 font-medium">
                                                  Date
                                                </th>
                                                <th className="pr-6 py-1 font-medium">
                                                  Rule
                                                </th>
                                                <th className="pr-6 py-1 font-medium">
                                                  Pts
                                                </th>
                                                <th className="pr-6 py-1 font-medium">
                                                  Notes
                                                </th>
                                                <th className="py-1 font-medium">
                                                  Reported by
                                                </th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {sInc.map((inc) => {
                                                const rule = rubric.find(
                                                  (r) =>
                                                    r.id === inc.rubricItemId,
                                                );
                                                return (
                                                  <tr
                                                    key={inc.id}
                                                    className="border-t border-zinc-200"
                                                  >
                                                    <td className="pr-6 py-2 text-zinc-500">
                                                      {fmtDate(inc.date)}
                                                    </td>
                                                    <td className="pr-6 py-2 font-semibold text-zinc-700">
                                                      {rule?.name ?? "Custom"}
                                                    </td>
                                                    <td
                                                      className={`pr-6 py-2 font-bold ${inc.points > 0 ? "text-emerald-600" : "text-rose-600"}`}
                                                    >
                                                      {inc.points > 0
                                                        ? "+"
                                                        : ""}
                                                      {inc.points}
                                                    </td>
                                                    <td className="pr-6 py-2 text-zinc-500">
                                                      {inc.notes || "—"}
                                                    </td>
                                                    <td className="py-2 text-zinc-400">
                                                      {inc.reportedBy}
                                                    </td>
                                                  </tr>
                                                );
                                              })}
                                            </tbody>
                                          </table>
                                        )}
                                      </td>
                                    </tr>
                                  )}
                                </Fragment>
                              );
                            },
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </SketchCard>
              )}

              {/* Classroom selector */}
              <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                <div className="flex items-center justify-between mb-4">
                  <p className="body-font text-xs font-semibold text-zinc-500 uppercase tracking-wide">
                    Select Classroom
                  </p>
                  {selectedLevel && (
                    <button
                      onClick={clearSelection}
                      className="inline-flex items-center gap-1 body-font text-xs text-zinc-400 hover:text-zinc-600"
                    >
                      <X size={11} /> Clear
                    </button>
                  )}
                </div>
                <div className="space-y-3">
                  <SelectorRow label="Level">
                    {availableLevels.map((l) => (
                      <PillButton
                        key={l}
                        label={LEVEL_LABELS[l]}
                        sublabel={l !== LEVEL_LABELS[l] ? l : undefined}
                        active={selectedLevel === l}
                        onClick={() => handleLevelSelect(l)}
                      />
                    ))}
                  </SelectorRow>
                  {selectedLevel && (
                    <SelectorRow label="Grade">
                      {gradesForLevel.map((g) => (
                        <PillButton
                          key={g}
                          label={g}
                          active={selectedGrade === g}
                          onClick={() => handleGradeSelect(g)}
                        />
                      ))}
                    </SelectorRow>
                  )}
                  {selectedGrade && classroomsForGrade.length > 1 && (
                    <SelectorRow label="Class">
                      {classroomsForGrade.map((room) => (
                        <PillButton
                          key={room.id}
                          label={room.subdivision}
                          sublabel={room.subdivisionType}
                          active={selectedClassroomId === room.id}
                          onClick={() => setSelectedClassroomId(room.id)}
                        />
                      ))}
                    </SelectorRow>
                  )}
                  {selectedClassroomObj && (
                    <div className="mt-1 flex items-center gap-2 rounded-xl bg-zinc-50 border border-zinc-100 px-3 py-2">
                      <span className="body-font text-xs text-zinc-500">
                        Viewing:
                      </span>
                      <span className="body-font text-xs font-semibold text-[#1A1020]">
                        {selectedClassroomObj.name}
                      </span>
                      <span className="body-font text-xs text-zinc-400">·</span>
                      <span className="body-font text-xs text-zinc-500">
                        {selectedClassroomObj.teacher}
                      </span>
                    </div>
                  )}
                </div>
              </SketchCard>

              {/* Behaviour content */}
              {!selectedClassroomId ? (
                <SketchCard className="rounded-xl bg-white border border-zinc-200/70 p-10">
                  <div className="flex flex-col items-center justify-center text-center">
                    <Shield size={20} className="text-zinc-400" />
                    <p className="mt-2 text-sm font-semibold text-zinc-700">
                      No classroom selected
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {!selectedLevel
                        ? "Choose a level above to get started."
                        : !selectedGrade
                          ? "Now pick a grade."
                          : "Choose a class to view behaviour records."}
                    </p>
                  </div>
                </SketchCard>
              ) : (
                <div className="space-y-4">
                  {/* Summary */}
                  <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <SketchCard className="rounded-xl bg-white p-4">
                      <p className="body-font text-xs text-zinc-400">
                        Students
                      </p>
                      <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
                        {bSummary.total}
                      </p>
                    </SketchCard>
                    <SketchCard className="rounded-xl bg-white p-4">
                      <p className="body-font text-xs text-zinc-400">
                        Avg Points
                      </p>
                      <p
                        className={`atlas-font mt-1 text-2xl font-black ${bSummary.avg >= 80 ? "text-emerald-700" : bSummary.avg >= 60 ? "text-amber-700" : "text-rose-700"}`}
                      >
                        {bSummary.avg}
                      </p>
                    </SketchCard>
                    <SketchCard className="rounded-xl bg-white p-4">
                      <p className="body-font text-xs text-zinc-400">
                        On Warning
                      </p>
                      <p className="atlas-font mt-1 text-2xl font-black text-amber-700">
                        {bSummary.warnings}
                      </p>
                    </SketchCard>
                    <SketchCard className="rounded-xl bg-white p-4">
                      <p className="body-font text-xs text-zinc-400">Serious</p>
                      <p className="atlas-font mt-1 text-2xl font-black text-rose-700">
                        {bSummary.serious}
                      </p>
                    </SketchCard>
                  </section>

                  {/* Log incident toggle */}
                  <div className="flex justify-end">
                    <button
                      onClick={() => setShowIncidentForm((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                    >
                      <Plus size={13} /> Log Incident
                    </button>
                  </div>

                  {showIncidentForm && (
                    <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                      <p className="body-font text-xs font-semibold text-zinc-700 mb-3">
                        New Incident
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <div>
                          <label className="body-font text-xs text-zinc-500">
                            Student
                          </label>
                          <select
                            value={incDraft.studentId}
                            onChange={(e) =>
                              setIncDraft((d) => ({
                                ...d,
                                studentId: e.target.value,
                              }))
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
                          >
                            <option value="">Select student</option>
                            {roster.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="body-font text-xs text-zinc-500">
                            Rule / Reward
                          </label>
                          <select
                            value={incDraft.rubricItemId}
                            onChange={(e) =>
                              setIncDraft((d) => ({
                                ...d,
                                rubricItemId: e.target.value,
                              }))
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
                          >
                            <option value="">Select rule</option>
                            {rubric.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name} ({r.points > 0 ? "+" : ""}
                                {r.points} pts)
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="body-font text-xs text-zinc-500">
                            Date
                          </label>
                          <input
                            type="date"
                            value={incDraft.date}
                            onChange={(e) =>
                              setIncDraft((d) => ({
                                ...d,
                                date: e.target.value,
                              }))
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
                          />
                        </div>
                        <div>
                          <label className="body-font text-xs text-zinc-500">
                            Reported by
                          </label>
                          <input
                            type="text"
                            value={incDraft.reportedBy}
                            onChange={(e) =>
                              setIncDraft((d) => ({
                                ...d,
                                reportedBy: e.target.value,
                              }))
                            }
                            placeholder={
                              selectedClassroomObj?.teacher ?? "Teacher name"
                            }
                            className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300"
                          />
                        </div>
                        <div className="sm:col-span-2 xl:col-span-4">
                          <label className="body-font text-xs text-zinc-500">
                            Notes
                          </label>
                          <input
                            type="text"
                            value={incDraft.notes}
                            onChange={(e) =>
                              setIncDraft((d) => ({
                                ...d,
                                notes: e.target.value,
                              }))
                            }
                            placeholder="Optional notes…"
                            className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300"
                          />
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end gap-2">
                        <button
                          onClick={() => setShowIncidentForm(false)}
                          className="body-font text-xs text-zinc-400 border border-zinc-200 rounded-lg px-3 py-1.5 hover:text-zinc-600"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={logIncident}
                          className="body-font text-xs text-white bg-[#1A1020] rounded-lg px-3 py-1.5"
                        >
                          Log Incident
                        </button>
                      </div>
                    </SketchCard>
                  )}

                  {/* Student behaviour table */}
                  <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50/60 px-3 py-2">
                      <span className="body-font text-sm font-semibold text-[#1A1020]">
                        {selectedClassroomObj?.name}
                      </span>
                      <span className="body-font text-xs text-zinc-500">
                        Term behaviour record · baseline {BASELINE} pts
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full body-font text-sm text-left">
                        <thead>
                          <tr className="text-zinc-400">
                            <th className="px-4 py-2.5 font-medium w-28">
                              Student ID
                            </th>
                            <th className="px-4 py-2.5 font-medium">Name</th>
                            <th className="px-4 py-2.5 font-medium w-44">
                              Points
                            </th>
                            <th className="px-4 py-2.5 font-medium w-20 text-center">
                              Incidents
                            </th>
                            <th className="px-4 py-2.5 font-medium">Status</th>
                            <th className="px-4 py-2.5 w-6" />
                          </tr>
                        </thead>
                        <tbody>
                          {studentData.map(
                            ({ student, pts, incidents: sInc }) => {
                              const status = behaviourStatus(pts);
                              const isExp = expandedStudentId === student.id;
                              return (
                                <Fragment key={student.id}>
                                  <tr
                                    className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors cursor-pointer"
                                    onClick={() =>
                                      setExpandedStudentId(
                                        isExp ? null : student.id,
                                      )
                                    }
                                  >
                                    <td className="px-4 py-3 text-zinc-400 text-xs font-mono">
                                      {student.id}
                                    </td>
                                    <td className="px-4 py-3 font-semibold text-[#1A1020]">
                                      {student.name}
                                    </td>
                                    <td className="px-4 py-3">
                                      <PointsBar pts={pts} />
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                      <span className="body-font text-xs font-semibold text-zinc-600">
                                        {sInc.length}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3">
                                      <span
                                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${status.classes}`}
                                      >
                                        {status.label}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-zinc-400">
                                      {isExp ? (
                                        <ChevronUp size={13} />
                                      ) : (
                                        <ChevronDown size={13} />
                                      )}
                                    </td>
                                  </tr>
                                  {isExp && (
                                    <tr className="bg-zinc-50/70 border-t border-zinc-100">
                                      <td colSpan={6} className="px-6 py-3">
                                        {sInc.length === 0 ? (
                                          <p className="body-font text-xs text-zinc-400 italic py-1">
                                            No incidents recorded for this
                                            student.
                                          </p>
                                        ) : (
                                          <table className="w-full body-font text-xs text-left">
                                            <thead>
                                              <tr className="text-zinc-400">
                                                <th className="pr-6 py-1 font-medium">
                                                  Date
                                                </th>
                                                <th className="pr-6 py-1 font-medium">
                                                  Rule
                                                </th>
                                                <th className="pr-6 py-1 font-medium">
                                                  Pts
                                                </th>
                                                <th className="pr-6 py-1 font-medium">
                                                  Notes
                                                </th>
                                                <th className="py-1 font-medium">
                                                  Reported by
                                                </th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {sInc.map((inc) => {
                                                const rule = rubric.find(
                                                  (r) =>
                                                    r.id === inc.rubricItemId,
                                                );
                                                return (
                                                  <tr
                                                    key={inc.id}
                                                    className="border-t border-zinc-200"
                                                  >
                                                    <td className="pr-6 py-2 text-zinc-500">
                                                      {fmtDate(inc.date)}
                                                    </td>
                                                    <td className="pr-6 py-2 font-semibold text-zinc-700">
                                                      {rule?.name ?? "Custom"}
                                                    </td>
                                                    <td
                                                      className={`pr-6 py-2 font-bold ${inc.points > 0 ? "text-emerald-600" : "text-rose-600"}`}
                                                    >
                                                      {inc.points > 0
                                                        ? "+"
                                                        : ""}
                                                      {inc.points}
                                                    </td>
                                                    <td className="pr-6 py-2 text-zinc-500">
                                                      {inc.notes || "—"}
                                                    </td>
                                                    <td className="py-2 text-zinc-400">
                                                      {inc.reportedBy}
                                                    </td>
                                                  </tr>
                                                );
                                              })}
                                            </tbody>
                                          </table>
                                        )}
                                      </td>
                                    </tr>
                                  )}
                                </Fragment>
                              );
                            },
                          )}
                        </tbody>
                      </table>
                    </div>
                  </SketchCard>
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════ PERMISSIONS TAB ══ */}
          {activeTab === "permissions" && (
            <div className="space-y-4">
              {/* Search bar */}
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={permSearchQuery}
                  onChange={(e) => setPermSearchQuery(e.target.value)}
                  placeholder="Search student by name…"
                  className="w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-10 py-2.5 body-font text-sm outline-none text-zinc-700 placeholder-zinc-400 focus:border-zinc-400"
                />
                {permSearchQuery && (
                  <button
                    onClick={() => setPermSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* Classroom selector */}
              <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                <div className="flex items-center justify-between mb-4">
                  <p className="body-font text-xs font-semibold text-zinc-500 uppercase tracking-wide">
                    Filter by Classroom
                  </p>
                  {selectedLevel && (
                    <button
                      onClick={clearSelection}
                      className="inline-flex items-center gap-1 body-font text-xs text-zinc-400 hover:text-zinc-600"
                    >
                      <X size={11} /> Clear
                    </button>
                  )}
                </div>
                <div className="space-y-3">
                  <SelectorRow label="Level">
                    {availableLevels.map((l) => (
                      <PillButton
                        key={l}
                        label={LEVEL_LABELS[l]}
                        sublabel={l !== LEVEL_LABELS[l] ? l : undefined}
                        active={selectedLevel === l}
                        onClick={() => handleLevelSelect(l)}
                      />
                    ))}
                  </SelectorRow>
                  {selectedLevel && (
                    <SelectorRow label="Grade">
                      {gradesForLevel.map((g) => (
                        <PillButton
                          key={g}
                          label={g}
                          active={selectedGrade === g}
                          onClick={() => handleGradeSelect(g)}
                        />
                      ))}
                    </SelectorRow>
                  )}
                  {selectedGrade && classroomsForGrade.length > 1 && (
                    <SelectorRow label="Class">
                      {classroomsForGrade.map((room) => (
                        <PillButton
                          key={room.id}
                          label={room.subdivision}
                          sublabel={room.subdivisionType}
                          active={selectedClassroomId === room.id}
                          onClick={() => setSelectedClassroomId(room.id)}
                        />
                      ))}
                    </SelectorRow>
                  )}
                  {selectedClassroomObj ? (
                    <div className="mt-1 flex items-center gap-2 rounded-xl bg-zinc-50 border border-zinc-100 px-3 py-2">
                      <span className="body-font text-xs text-zinc-500">
                        Viewing:
                      </span>
                      <span className="body-font text-xs font-semibold text-[#1A1020]">
                        {selectedClassroomObj.name}
                      </span>
                      <span className="body-font text-xs text-zinc-400">·</span>
                      <span className="body-font text-xs text-zinc-500">
                        {selectedClassroomObj.teacher}
                      </span>
                    </div>
                  ) : (
                    <p className="body-font text-xs text-zinc-400 italic">
                      No classroom selected — showing all permissions.
                    </p>
                  )}
                </div>
              </SketchCard>

              {/* Status filter + Log Request */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="body-font text-xs text-zinc-500">
                    Status
                  </label>
                  <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
                    {(["All", "Pending", "Approved", "Denied"] as const).map(
                      (s) => (
                        <button
                          key={s}
                          onClick={() => setPermStatusFilter(s)}
                          className={`px-3 py-2 body-font text-xs font-semibold transition-colors ${permStatusFilter === s ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50"}`}
                        >
                          {s}
                        </button>
                      ),
                    )}
                  </div>
                </div>
                <div className="ml-auto">
                  <button
                    onClick={() => setShowPermForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                  >
                    <Plus size={13} /> Log Request
                  </button>
                </div>
              </div>

              {/* Log permission form */}
              {showPermForm && (
                <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                  <p className="body-font text-xs font-semibold text-zinc-700 mb-3">
                    Log Permission Request
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <div>
                      <label className="body-font text-xs text-zinc-500">
                        Student Name
                      </label>
                      <input
                        type="text"
                        value={permDraft.studentName}
                        onChange={(e) =>
                          setPermDraft((d) => ({
                            ...d,
                            studentName: e.target.value,
                          }))
                        }
                        placeholder="Full name"
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300"
                      />
                    </div>
                    <div>
                      <label className="body-font text-xs text-zinc-500">
                        Classroom
                      </label>
                      <select
                        value={permDraft.classroomId}
                        onChange={(e) =>
                          setPermDraft((d) => ({
                            ...d,
                            classroomId: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
                      >
                        <option value="">Select classroom</option>
                        {rosterClassrooms.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="body-font text-xs text-zinc-500">
                        Type
                      </label>
                      <select
                        value={permDraft.type}
                        onChange={(e) =>
                          setPermDraft((d) => ({
                            ...d,
                            type: e.target.value as PermissionType,
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
                      >
                        {PERMISSION_TYPES.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="body-font text-xs text-zinc-500">
                        Date
                      </label>
                      <input
                        type="date"
                        value={permDraft.date}
                        onChange={(e) =>
                          setPermDraft((d) => ({ ...d, date: e.target.value }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="body-font text-xs text-zinc-500">
                        Reason
                      </label>
                      <input
                        type="text"
                        value={permDraft.reason}
                        onChange={(e) =>
                          setPermDraft((d) => ({
                            ...d,
                            reason: e.target.value,
                          }))
                        }
                        placeholder="State the reason for this request"
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300"
                      />
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    <button
                      onClick={() => setShowPermForm(false)}
                      className="body-font text-xs text-zinc-400 border border-zinc-200 rounded-lg px-3 py-1.5 hover:text-zinc-600"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={logPermission}
                      className="body-font text-xs text-white bg-[#1A1020] rounded-lg px-3 py-1.5"
                    >
                      Submit Request
                    </button>
                  </div>
                </SketchCard>
              )}

              {/* Permissions table */}
              <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                {filteredPermissions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <Users size={20} className="text-zinc-400" />
                    <p className="mt-2 text-sm font-semibold text-zinc-700">
                      No requests found
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Try adjusting the filters or log a new request.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full body-font text-sm text-left">
                      <thead>
                        <tr className="text-zinc-400">
                          <th className="px-4 py-2.5 font-medium">Student</th>
                          <th className="px-4 py-2.5 font-medium">Class</th>
                          <th className="px-4 py-2.5 font-medium">Type</th>
                          <th className="px-4 py-2.5 font-medium">Date</th>
                          <th className="px-4 py-2.5 font-medium">Reason</th>
                          <th className="px-4 py-2.5 font-medium">Status</th>
                          <th className="px-4 py-2.5 font-medium">
                            Approved by
                          </th>
                          <th className="px-4 py-2.5" />
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPermissions.map((perm) => (
                          <tr
                            key={perm.id}
                            className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors text-[#1A1020]"
                          >
                            <td className="px-4 py-3 font-semibold">
                              {perm.studentName}
                            </td>
                            <td className="px-4 py-3 text-zinc-600">
                              {perm.classroomName}
                            </td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs font-semibold text-zinc-600">
                                {perm.type}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-zinc-600">
                              {fmtDate(perm.date)}
                            </td>
                            <td
                              className="px-4 py-3 text-zinc-500 max-w-52 truncate"
                              title={perm.reason}
                            >
                              {perm.reason}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${permStatusClasses(perm.status)}`}
                              >
                                {perm.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-zinc-400 text-xs">
                              {perm.approvedBy ?? "—"}
                            </td>
                            <td className="px-4 py-3">
                              {perm.status === "Pending" && (
                                <div className="flex gap-1.5">
                                  <button
                                    onClick={() => approvePermission(perm.id)}
                                    className="body-font text-[11px] font-semibold text-emerald-700 border border-emerald-200 bg-emerald-50 rounded-lg px-2 py-1 hover:bg-emerald-100 transition-colors"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => denyPermission(perm.id)}
                                    className="body-font text-[11px] font-semibold text-rose-700 border border-rose-200 bg-rose-50 rounded-lg px-2 py-1 hover:bg-rose-100 transition-colors"
                                  >
                                    Deny
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </SketchCard>
            </div>
          )}
        </>
      )}
    </div>
  );
}
