"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CheckCircle2,
  Download,
  Eye,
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
import GradeLevelPills from "@/components/admin/academics/shared/GradeLevelPills";
import SketchCard from "@/components/admin/common/SketchCard";
import { TableSkeleton } from "@/components/ui/Skeletons";
import { api } from "@/lib/api";
import { getGrades, getSections, type Grade, type Section } from "@/lib/classrooms";
import { resolveConductRecord, type ConductRecord } from "@/lib/conduct";

// ─── Types ───────────────────────────────────────────────────────────────────

type RubricCategory = "Misconduct" | "Academic" | "Reward";

type RubricItem = {
  id: string;
  name: string;
  description: string;
  points: number;
  category: RubricCategory;
};

type PermissionType = "ONE_TIME" | "RECURRING";
type PermissionStatus = "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED";
type RequestedBy = "ADMIN" | "TEACHER" | "PARENT";

type PermissionRequest = {
  id: string;
  studentId: string;
  studentName: string;
  sectionId: string;
  sectionName: string;
  permissionType: PermissionType;
  fromDate: string;
  toDate: string;
  reason: string;
  status: PermissionStatus;
  requestedBy: RequestedBy;
  approvedBy?: string;
  remarks?: string;
  schedule?: { days?: number[] } | null;
};

// Real shape returned by GET /permissions — nested student/grade/section
type ApiPermission = {
  id: string;
  studentId: string;
  permissionType?: string;
  fromDate?: string;
  toDate?: string;
  reason?: string;
  status?: string;
  requestedBy?: string;
  approvedBy?: string;
  remarks?: string;
  schedule?: { days?: number[] } | null;
  student?: {
    firstName: string;
    lastName: string;
    grade?: { name: string; code?: string };
    section?: { id: string; name: string };
  };
};

// Real behaviour points from /conduct/points
type StudentPoints = {
  id: string;
  studentId: string; // student UUID
  currentPoints: number;
  student: {
    id?: string;
    studentId?: string; // display ID
    firstName: string;
    lastName: string;
  };
};

// ─── Constants ────────────────────────────────────────────────────────────────

const INITIAL_RUBRIC: RubricItem[] = [
  { id: "r1", name: "Late arrival", description: "Arriving after bell without a valid excuse", points: -2, category: "Misconduct" },
  { id: "r2", name: "Class disruption", description: "Interrupting lessons or disturbing other students", points: -5, category: "Misconduct" },
  { id: "r3", name: "Phone use in class", description: "Unauthorized mobile device use during lessons", points: -3, category: "Misconduct" },
  { id: "r4", name: "Missing prep/study", description: "Absent from supervised study without reason", points: -5, category: "Misconduct" },
  { id: "r5", name: "Fighting", description: "Physical altercation with another student", points: -15, category: "Misconduct" },
  { id: "r6", name: "Academic dishonesty", description: "Cheating in tests or exams", points: -10, category: "Academic" },
  { id: "r7", name: "Incomplete homework", description: "Repeatedly failing to submit assignments", points: -3, category: "Academic" },
  { id: "r8", name: "Good behaviour", description: "Exceptional conduct recognised by a teacher", points: 5, category: "Reward" },
  { id: "r9", name: "Academic excellence", description: "Top performance in an assessment", points: 10, category: "Reward" },
  { id: "r10", name: "Community service", description: "Voluntary participation in school service", points: 8, category: "Reward" },
];

const CATEGORY_CONFIG: Record<RubricCategory, { icon: React.ElementType; textColor: string; bgColor: string; borderColor: string }> = {
  Misconduct: { icon: AlertTriangle, textColor: "text-rose-700", bgColor: "bg-rose-50", borderColor: "border-rose-200" },
  Academic: { icon: BookOpen, textColor: "text-amber-700", bgColor: "bg-amber-50", borderColor: "border-amber-200" },
  Reward: { icon: Gift, textColor: "text-emerald-700", bgColor: "bg-emerald-50", borderColor: "border-emerald-200" },
};

const BASELINE = 100;

const PERMISSION_TYPE_OPTIONS: { value: PermissionType; label: string }[] = [
  { value: "ONE_TIME", label: "One-Time" },
  { value: "RECURRING", label: "Recurring" },
];

const PERMISSION_STATUS_LABEL: Record<PermissionStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  EXPIRED: "Expired",
};

const REQUESTED_BY_CONFIG: Record<RequestedBy, { label: string; classes: string }> = {
  PARENT: { label: "Parent", classes: "border-indigo-200 bg-indigo-50 text-indigo-700" },
  TEACHER: { label: "Teacher", classes: "border-sky-200 bg-sky-50 text-sky-700" },
  ADMIN: { label: "Staff", classes: "border-zinc-200 bg-zinc-50 text-zinc-600" },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function behaviourStatus(pts: number): { label: string; classes: string } {
  if (pts >= 95) return { label: "Excellent", classes: "border-emerald-200 bg-emerald-50 text-emerald-700" };
  if (pts >= 80) return { label: "Good", classes: "border-green-200 bg-green-50 text-green-700" };
  if (pts >= 60) return { label: "Warning", classes: "border-amber-200 bg-amber-50 text-amber-700" };
  return { label: "Serious", classes: "border-rose-200 bg-rose-50 text-rose-700" };
}

// Backend ConductType enum is WARNING | SUSPENSION | PRAISE | DETENTION —
// derive one from the rubric rule since the rubric only tracks category + points.
function deriveConductType(rule: RubricItem): "WARNING" | "SUSPENSION" | "PRAISE" | "DETENTION" {
  if (rule.category === "Reward") return "PRAISE";
  const abs = Math.abs(rule.points);
  if (abs >= 10) return "SUSPENSION";
  if (abs >= 5) return "DETENTION";
  return "WARNING";
}

// Backend severity is an integer 1-3 (Minor/Moderate/Major), not a string label.
function deriveSeverity(rule: RubricItem): 1 | 2 | 3 {
  const abs = Math.abs(rule.points);
  if (abs >= 10) return 3;
  if (abs >= 5) return 2;
  return 1;
}

function permStatusClasses(s: PermissionStatus) {
  if (s === "APPROVED") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (s === "REJECTED") return "border-rose-200 bg-rose-50 text-rose-700";
  if (s === "EXPIRED") return "border-zinc-200 bg-zinc-50 text-zinc-500";
  return "border-amber-200 bg-amber-50 text-amber-700";
}

function fmtDate(d?: string) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
}

// The sanction (ConductRecord.type) that was applied for an incident.
const SANCTION_LABEL: Record<ConductRecord["type"], { label: string; classes: string }> = {
  WARNING: { label: "Warning", classes: "border-amber-200 bg-amber-50 text-amber-700" },
  DETENTION: { label: "Detention", classes: "border-orange-200 bg-orange-50 text-orange-700" },
  SUSPENSION: { label: "Suspension", classes: "border-rose-200 bg-rose-50 text-rose-700" },
  PRAISE: { label: "Praise", classes: "border-emerald-200 bg-emerald-50 text-emerald-700" },
};

function severityLabel(s: number) {
  return s >= 3 ? "Major" : s === 2 ? "Moderate" : "Minor";
}

function mapApiPermission(p: ApiPermission): PermissionRequest {
  return {
    id: p.id,
    studentId: p.studentId,
    studentName: p.student ? `${p.student.firstName} ${p.student.lastName}` : "—",
    sectionId: p.student?.section?.id ?? "",
    sectionName: p.student?.grade && p.student?.section
      ? `${p.student.grade.code ?? p.student.grade.name}${p.student.section.name}`
      : (p.student?.section?.name ?? "—"),
    permissionType: (p.permissionType as PermissionType) ?? "ONE_TIME",
    fromDate: p.fromDate ?? "",
    toDate: p.toDate ?? "",
    reason: p.reason ?? "",
    status: (p.status as PermissionStatus) ?? "PENDING",
    requestedBy: (p.requestedBy as RequestedBy) ?? "ADMIN",
    approvedBy: p.approvedBy,
    remarks: p.remarks,
    schedule: p.schedule ?? null,
  };
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

const DAYS_OF_WEEK = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

const WEEKDAYS = [1, 2, 3, 4, 5];

function toggleScheduleDay(days: number[], day: number): number[] {
  return days.includes(day)
    ? days.filter((d) => d !== day)
    : [...days, day].sort((a, b) => a - b);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function PillButton({ label, sublabel, active, onClick }: { label: string; sublabel?: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex flex-col items-center rounded-xl border px-3.5 py-2 body-font text-sm font-semibold transition-colors focus:outline-none ${
        active ? "border-[#427AB5] bg-[#427AB5] text-white" : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
      }`}
    >
      <span>{label}</span>
      {sublabel && <span className={`text-[10px] font-normal mt-0.5 ${active ? "text-zinc-300" : "text-zinc-400"}`}>{sublabel}</span>}
    </button>
  );
}

function SelectorRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="body-font text-xs text-zinc-400 whitespace-nowrap pt-2.5 w-16 shrink-0 text-right">{label}</span>
      <ChevronRight size={13} className="text-zinc-300 mt-2.5 shrink-0" />
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

// Search-as-you-type picker: type to filter, click a result to select.
// Generic so it can drive both the student and rule/reward pickers below.
function SearchCombobox<T>({
  items,
  value,
  onSelect,
  getId,
  getLabel,
  getSublabel,
  placeholder,
}: {
  items: T[];
  value: string;
  onSelect: (id: string) => void;
  getId: (item: T) => string;
  getLabel: (item: T) => string;
  getSublabel?: (item: T) => string;
  placeholder: string;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const selected = items.find((i) => getId(i) === value);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = q ? items.filter((i) => getLabel(i).toLowerCase().includes(q)) : items;
    return pool.slice(0, 8);
  }, [items, query]);

  return (
    <div className="relative">
      <div className="relative">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
        <input
          type="text"
          value={open ? query : (selected ? getLabel(selected) : "")}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            if (value) onSelect("");
          }}
          onFocus={() => {
            setQuery("");
            setOpen(true);
          }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-zinc-200 bg-white pl-8 pr-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-400 focus:border-zinc-400"
        />
      </div>
      {open && (
        <div className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-zinc-200 bg-white shadow-lg">
          {results.length === 0 ? (
            <p className="px-3 py-2 body-font text-xs text-zinc-400">No matches</p>
          ) : (
            results.map((item) => (
              <button
                key={getId(item)}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelect(getId(item));
                  setQuery("");
                  setOpen(false);
                }}
                className="flex w-full flex-col items-start px-3 py-2 text-left hover:bg-zinc-50 transition-colors"
              >
                <span className="body-font text-sm font-medium text-[#1A1020]">{getLabel(item)}</span>
                {getSublabel && (
                  <span className="body-font text-xs text-zinc-400">{getSublabel(item)}</span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function PointsBar({ pts }: { pts: number }) {
  const pct = Math.min(Math.max(pts, 0), 100);
  const color = pts >= 95 ? "bg-emerald-500" : pts >= 80 ? "bg-green-500" : pts >= 60 ? "bg-amber-500" : "bg-rose-500";
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-20 bg-zinc-100 rounded-full h-1.5 shrink-0">
        <div className={`h-1.5 rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="body-font text-xs font-bold text-zinc-700">{pts} pts</span>
    </div>
  );
}

// Expanded per-student incident log: shows the DATE, the SANCTION (record.type)
// together with the description, the severity, and the incident status.
function IncidentDetailTable({
  records,
  onResolve,
}: {
  records: ConductRecord[];
  onResolve: (record: ConductRecord) => void;
}) {
  if (records.length === 0) {
    return <p className="body-font text-xs text-zinc-400 italic py-1">No incidents recorded.</p>;
  }
  return (
    <table className="w-full body-font text-xs text-left">
      <thead>
        <tr className="text-zinc-400">
          <th className="pr-6 py-1 font-medium w-28">Date</th>
          <th className="pr-6 py-1 font-medium">Sanction &amp; description</th>
          <th className="pr-6 py-1 font-medium w-24">Severity</th>
          <th className="py-1 font-medium w-24">Status</th>
          <th className="py-1 font-medium w-24 text-right">Action</th>
        </tr>
      </thead>
      <tbody>
        {records.map((rec) => {
          const sanction = SANCTION_LABEL[rec.type] ?? {
            label: rec.type,
            classes: "border-zinc-200 bg-zinc-50 text-zinc-600",
          };
          return (
            <tr key={rec.id} className="border-t border-zinc-200 align-top">
              <td className="pr-6 py-2 font-semibold text-zinc-600 whitespace-nowrap">{fmtDate(rec.date)}</td>
              <td className="pr-6 py-2">
                <span className={`mr-2 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${sanction.classes}`}>
                  {sanction.label}
                </span>
                <span className="font-semibold text-zinc-700">{rec.description || "—"}</span>
                {rec.resolutionNotes ? (
                  <p className="mt-1 text-[11px] leading-4 text-zinc-400">
                    Resolution: {rec.resolutionNotes}
                  </p>
                ) : null}
              </td>
              <td className="pr-6 py-2 text-zinc-500">{severityLabel(rec.severity)}</td>
              <td className="py-2">
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    rec.incidentStatus === "RESOLVED"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : rec.incidentStatus === "DISMISSED"
                        ? "border-zinc-200 bg-zinc-100 text-zinc-500"
                        : "border-amber-200 bg-amber-50 text-amber-700"
                  }`}
                >
                  {rec.incidentStatus === "RESOLVED"
                    ? "Resolved"
                    : rec.incidentStatus === "DISMISSED"
                      ? "Dismissed"
                      : "Active"}
                </span>
              </td>
              <td className="py-2 text-right">
                {rec.incidentStatus === "ACTIVE" ? (
                  <button
                    type="button"
                    onClick={() => onResolve(rec)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                  >
                    <CheckCircle2 size={11} />
                    Resolve
                  </button>
                ) : (
                  <span className="text-zinc-300">—</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AcademicsDisciplinePage() {
  const [activeTab, setActiveTab] = useState<"behaviour" | "permissions">("behaviour");
  const [view, setView] = useState<"main" | "rubric">("main");

  // ── Classroom selector state ──────────────────────────────────────────────
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [isLoadingTree, setIsLoadingTree] = useState(true);

  const [selectedGradeId, setSelectedGradeId] = useState<string | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState("");

  // ── Conduct records ───────────────────────────────────────────────────────
  const [conductRecords, setConductRecords] = useState<ConductRecord[]>([]);
  const [isLoadingConduct, setIsLoadingConduct] = useState(false);
  const [studentPoints, setStudentPoints] = useState<StudentPoints[]>([]);
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const [incDraft, setIncDraft] = useState({ studentId: "", rubricItemId: "", date: todayIso(), notes: "" });
  const [incSubmitting, setIncSubmitting] = useState(false);
  const [sectionStudents, setSectionStudents] = useState<{ id: string; name: string }[]>([]);
  const [resolvingRecord, setResolvingRecord] = useState<ConductRecord | null>(null);
  const [resolveDraft, setResolveDraft] = useState({ resolutionNotes: "", actionTaken: "" });
  const [resolveSubmitting, setResolveSubmitting] = useState(false);
  const [resolveError, setResolveError] = useState("");

  // ── Permissions ───────────────────────────────────────────────────────────
  const [permissions, setPermissions] = useState<PermissionRequest[]>([]);
  const [isLoadingPerms, setIsLoadingPerms] = useState(false);
  const [showPermForm, setShowPermForm] = useState(false);
  const [permStatusFilter, setPermStatusFilter] = useState<"All" | PermissionStatus>("All");
  const [permSearchQuery, setPermSearchQuery] = useState("");
  const [debouncedPermSearch, setDebouncedPermSearch] = useState("");
  const [permDraft, setPermDraft] = useState({
    studentId: "",
    permissionType: "ONE_TIME" as PermissionType,
    fromDate: todayIso(),
    toDate: todayIso(),
    reason: "",
    scheduleDays: [] as number[],
  });
  const [permSubmitting, setPermSubmitting] = useState(false);
  const [viewingPermission, setViewingPermission] = useState<PermissionRequest | null>(null);

  // ── Rubric ────────────────────────────────────────────────────────────────
  const [rubric, setRubric] = useState<RubricItem[]>(INITIAL_RUBRIC);
  const [editingRubric, setEditingRubric] = useState(false);
  const [draftRubric, setDraftRubric] = useState<RubricItem[]>([]);

  // ── Search ────────────────────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState("");
  const [searchExpandedId, setSearchExpandedId] = useState<string | null>(null);

  // ── Load grades on mount ──────────────────────────────────────────────────
  useEffect(() => {
    getGrades()
      .then((res) => setGrades(res.items ?? []))
      .catch(() => setGrades([]))
      .finally(() => setIsLoadingTree(false));
  }, []);

  useEffect(() => {
    if (!selectedGradeId) { setSections([]); return; }
    getSections(selectedGradeId)
      .then((res) => {
        const items = res.items ?? [];
        setSections(items);
        if (items.length === 1) setSelectedSectionId(items[0].id);
      })
      .catch(() => setSections([]));
  }, [selectedGradeId]);

  // ── Load conduct records for selected section ─────────────────────────────
  useEffect(() => {
    if (!selectedSectionId) {
      setConductRecords([]);
      return;
    }
    setIsLoadingConduct(true);
    api.get<ConductRecord[]>("/conduct/records", { sectionId: selectedSectionId, page: 1, limit: 200 })
      .then((res) => {
        const data = (res as unknown as { data: ConductRecord[] }).data ?? [];
        setConductRecords(data);
      })
      .catch(() => setConductRecords([]))
      .finally(() => setIsLoadingConduct(false));
  }, [selectedSectionId]);

  // ── Load real behaviour points for selected section ───────────────────────
  function loadPoints(sectionId: string) {
    if (!sectionId) {
      setStudentPoints([]);
      return;
    }
    api.get<any>("/conduct/points", { sectionId, page: 1, limit: 200 })
      .then((res) => {
        const result = (res as unknown as { data: any }).data ?? {};
        const items: StudentPoints[] = result.data ?? (Array.isArray(result) ? result : []);
        setStudentPoints(items);
      })
      .catch(() => setStudentPoints([]));
  }

  useEffect(() => {
    loadPoints(selectedSectionId);
  }, [selectedSectionId]);

  // ── Load students for selected section (for incident form) ────────────────
  useEffect(() => {
    if (!selectedSectionId) {
      setSectionStudents([]);
      return;
    }
    api.get<any>("/students", { sectionId: selectedSectionId, page: 1, limit: 200 })
      .then((res) => {
        const result = (res as unknown as { data: any }).data ?? {};
        const items: any[] = result.items ?? (Array.isArray(result) ? result : []);
        setSectionStudents(items.map((s: any) => ({
          id: s.id,
          name: `${s.firstName} ${s.lastName}`,
        })));
      })
      .catch(() => setSectionStudents([]));
  }, [selectedSectionId]);

  // Debounce the permission search so it queries the server per pause.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedPermSearch(permSearchQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [permSearchQuery]);

  // ── Load permissions ──────────────────────────────────────────────────────
  // Filters are applied server-side (status / section / search) so we fetch
  // only what the current view needs, instead of pulling every tenant
  // permission and filtering in the browser.
  useEffect(() => {
    if (activeTab !== "permissions") return;
    setIsLoadingPerms(true);
    api
      .get<ApiPermission[]>("/permissions", {
        page: 1,
        limit: 200,
        status: permStatusFilter !== "All" ? permStatusFilter : undefined,
        sectionId: selectedSectionId || undefined,
        search: debouncedPermSearch || undefined,
      })
      .then((res) => {
        const raw = (res as unknown as { data: ApiPermission[] }).data ?? [];
        setPermissions(raw.map(mapApiPermission));
      })
      .catch(() => setPermissions([]))
      .finally(() => setIsLoadingPerms(false));
  }, [activeTab, permStatusFilter, selectedSectionId, debouncedPermSearch]);

  // ── Selector helpers ──────────────────────────────────────────────────────
  const selectedGrade = grades.find((g) => g.id === selectedGradeId);
  const selectedSection = sections.find((s) => s.id === selectedSectionId);

  function handleGradeSelect(grade: Grade) {
    if (selectedGradeId === grade.id) return;
    setSelectedGradeId(grade.id);
    setSelectedSectionId("");
    setSections([]);
  }

  function clearSelection() {
    setSelectedGradeId(null);
    setSelectedSectionId("");
    setSections([]);
  }

  // ── Behaviour derived data ────────────────────────────────────────────────
  // Real behaviour points (from /conduct/points), with each student's incident
  // records attached for the expandable detail view.
  const recordsByStudent = useMemo(() => {
    const map = new Map<string, ConductRecord[]>();
    for (const rec of conductRecords) {
      const arr = map.get(rec.studentId) ?? [];
      arr.push(rec);
      map.set(rec.studentId, arr);
    }
    return map;
  }, [conductRecords]);

  const studentData = useMemo(() => {
    return studentPoints
      .map((p) => ({
        studentId: p.studentId,
        studentName: `${p.student.firstName} ${p.student.lastName}`,
        pts: p.currentPoints,
        records: recordsByStudent.get(p.studentId) ?? [],
      }))
      .sort((a, b) => a.pts - b.pts);
  }, [studentPoints, recordsByStudent]);

  const bSummary = useMemo(() => {
    const avg = studentData.length ? Math.round(studentData.reduce((s, d) => s + d.pts, 0) / studentData.length) : 0;
    return {
      total: studentData.length,
      avg,
      warnings: studentData.filter((d) => d.pts >= 60 && d.pts < 80).length,
      serious: studentData.filter((d) => d.pts < 60).length,
    };
  }, [studentData]);

  // ── Global search ─────────────────────────────────────────────────────────
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return studentData.filter((d) => d.studentName.toLowerCase().includes(q));
  }, [searchQuery, studentData]);

  // ── Incident handlers ─────────────────────────────────────────────────────
  async function logIncident() {
    const rule = rubric.find((r) => r.id === incDraft.rubricItemId);
    if (!incDraft.studentId || !rule) return;
    setIncSubmitting(true);
    const reason = rule.name + (incDraft.notes ? `: ${incDraft.notes}` : "");
    try {
      // 1) Record the incident in the conduct log
      await api.post("/conduct/records", {
        studentId: incDraft.studentId,
        type: deriveConductType(rule),
        description: reason,
        date: incDraft.date,
        severity: deriveSeverity(rule),
      });

      // 2) Apply the real behaviour-point change
      if (rule.points < 0) {
        await api.post("/conduct/points/deduct", {
          studentId: incDraft.studentId,
          points: Math.abs(rule.points),
          reason,
          category: rule.category,
        });
      } else if (rule.points > 0) {
        await api.post("/conduct/points/add", {
          studentId: incDraft.studentId,
          points: rule.points,
          reason,
        });
      }

      // Refresh records + points
      const res = await api.get<ConductRecord[]>("/conduct/records", { sectionId: selectedSectionId, page: 1, limit: 200 });
      setConductRecords((res as unknown as { data: ConductRecord[] }).data ?? []);
      loadPoints(selectedSectionId);
      setIncDraft({ studentId: "", rubricItemId: "", date: todayIso(), notes: "" });
      setShowIncidentForm(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to log incident.");
    } finally {
      setIncSubmitting(false);
    }
  }

  function openResolveDialog(record: ConductRecord) {
    setResolvingRecord(record);
    setResolveDraft({
      resolutionNotes: record.resolutionNotes ?? "",
      actionTaken: record.actionTaken ?? "",
    });
    setResolveError("");
  }

  function closeResolveDialog() {
    if (resolveSubmitting) return;
    setResolvingRecord(null);
    setResolveDraft({ resolutionNotes: "", actionTaken: "" });
    setResolveError("");
  }

  async function resolveIncident() {
    if (!resolvingRecord || !resolveDraft.resolutionNotes.trim()) return;
    setResolveSubmitting(true);
    setResolveError("");

    try {
      const updated = await resolveConductRecord(
        resolvingRecord.id,
        resolveDraft.resolutionNotes.trim(),
        resolveDraft.actionTaken.trim(),
      );
      setConductRecords((records) =>
        records.map((record) =>
          record.id === resolvingRecord.id ? updated : record,
        ),
      );
      setResolvingRecord(null);
      setResolveDraft({ resolutionNotes: "", actionTaken: "" });
    } catch (error) {
      setResolveError(
        error instanceof Error ? error.message : "Failed to resolve this case.",
      );
    } finally {
      setResolveSubmitting(false);
    }
  }

  // ── Permission handlers ───────────────────────────────────────────────────
  async function approvePermission(id: string) {
    try {
      const res = await api.post<ApiPermission>(`/permissions/${id}/approve`);
      const updated = (res as unknown as { data: ApiPermission }).data;
      setPermissions((prev) => prev.map((p) => (p.id === id ? mapApiPermission(updated) : p)));
    } catch { /* ignore */ }
  }

  async function denyPermission(id: string) {
    try {
      const res = await api.post<ApiPermission>(`/permissions/${id}/reject`);
      const updated = (res as unknown as { data: ApiPermission }).data;
      setPermissions((prev) => prev.map((p) => (p.id === id ? mapApiPermission(updated) : p)));
    } catch { /* ignore */ }
  }

  async function logPermission() {
    if (!permDraft.studentId || !permDraft.reason) return;
    if (permDraft.permissionType === "RECURRING" && permDraft.scheduleDays.length === 0) return;
    setPermSubmitting(true);
    try {
      await api.post("/permissions", {
        studentId: permDraft.studentId,
        permissionType: permDraft.permissionType,
        reason: permDraft.reason,
        fromDate: permDraft.fromDate,
        toDate: permDraft.toDate,
        scheduleDays:
          permDraft.permissionType === "RECURRING" ? permDraft.scheduleDays : undefined,
      });
      // Refresh
      const res = await api.get<ApiPermission[]>("/permissions", { page: 1, limit: 200 });
      const raw = (res as unknown as { data: ApiPermission[] }).data ?? [];
      setPermissions(raw.map(mapApiPermission));
      setPermDraft({ studentId: "", permissionType: "ONE_TIME", fromDate: todayIso(), toDate: todayIso(), reason: "", scheduleDays: [] });
      setShowPermForm(false);
    } catch { /* ignore */ } finally {
      setPermSubmitting(false);
    }
  }

  const filteredPermissions = useMemo(() => {
    let list = permissions;
    if (permStatusFilter !== "All") list = list.filter((p) => p.status === permStatusFilter);
    if (selectedSectionId) list = list.filter((p) => p.sectionId === selectedSectionId);
    if (permSearchQuery.trim()) list = list.filter((p) => p.studentName.toLowerCase().includes(permSearchQuery.trim().toLowerCase()));
    return list;
  }, [permissions, permStatusFilter, selectedSectionId, permSearchQuery]);

  // ── Rubric handlers ───────────────────────────────────────────────────────
  function startEdit() { setDraftRubric(rubric.map((r) => ({ ...r }))); setEditingRubric(true); }
  function saveRubric() { setRubric(draftRubric.filter((r) => r.name.trim())); setEditingRubric(false); }
  function updateDraft(id: string, field: keyof RubricItem, val: string | number) {
    setDraftRubric((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: val } : r)));
  }
  function addRule() { setDraftRubric((prev) => [...prev, { id: `r-${Date.now()}`, name: "", description: "", points: -1, category: "Misconduct" }]); }
  function removeRule(id: string) { setDraftRubric((prev) => prev.filter((r) => r.id !== id)); }

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">
      {view === "rubric" ? (
        <>
          <div className="flex items-center justify-between">
            <button
              onClick={() => { setView("main"); setEditingRubric(false); }}
              className="inline-flex items-center gap-1.5 body-font text-sm font-semibold text-zinc-500 hover:text-[#1A1020] transition-colors"
            >
              <ArrowLeft size={15} /> Back to Discipline & Permissions
            </button>
            <div className="flex items-center gap-2">
              {!editingRubric ? (
                <button onClick={startEdit} className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
                  <Pencil size={12} /> Edit Rubric
                </button>
              ) : (
                <>
                  <button onClick={() => setEditingRubric(false)} className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50">
                    <X size={12} /> Cancel
                  </button>
                  <button onClick={saveRubric} className="inline-flex items-center gap-1.5 rounded-xl border border-[#1A1020] bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white hover:bg-zinc-800">
                    <Save size={12} /> Save
                  </button>
                </>
              )}
            </div>
          </div>

          <div>
            <p className="atlas-font text-xl font-black text-[#1A1020]">Sanctions Rubric</p>
            <p className="body-font text-xs text-zinc-500 mt-1">{rubric.length} rules · Students start at {BASELINE} pts each term</p>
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
                      <th className="pb-3 font-medium w-16 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(["Misconduct", "Academic", "Reward"] as RubricCategory[]).flatMap((cat) => {
                      const cfg = CATEGORY_CONFIG[cat];
                      const Icon = cfg.icon;
                      const items = rubric.filter((r) => r.category === cat);
                      return items.map((item, i) => (
                        <tr key={item.id} className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors">
                          {i === 0 ? (
                            <td rowSpan={items.length} className="pr-6 py-3 align-middle">
                              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${cfg.textColor} ${cfg.bgColor} ${cfg.borderColor}`}>
                                <Icon size={11} />{cat}
                              </span>
                            </td>
                          ) : null}
                          <td className="pr-6 py-3 font-semibold text-[#1A1020]">{item.name}</td>
                          <td className="pr-6 py-3 text-zinc-500 text-xs leading-relaxed">{item.description}</td>
                          <td className={`py-3 text-right font-bold ${item.points > 0 ? "text-emerald-600" : "text-rose-600"}`}>
                            {item.points > 0 ? "+" : ""}{item.points}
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
                          <select value={item.category} onChange={(e) => updateDraft(item.id, "category", e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs outline-none text-zinc-700">
                            <option>Misconduct</option><option>Academic</option><option>Reward</option>
                          </select>
                        </td>
                        <td className="py-2 pr-3">
                          <input type="text" value={item.name} onChange={(e) => updateDraft(item.id, "name", e.target.value)} placeholder="Rule name" className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs outline-none text-zinc-700 placeholder-zinc-300" />
                        </td>
                        <td className="py-2 pr-3">
                          <input type="text" value={item.description} onChange={(e) => updateDraft(item.id, "description", e.target.value)} placeholder="Short description" className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs outline-none text-zinc-700 placeholder-zinc-300" />
                        </td>
                        <td className="py-2 pr-3">
                          <input type="number" value={item.points} onChange={(e) => updateDraft(item.id, "points", parseInt(e.target.value) || 0)} className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs outline-none text-zinc-700" />
                        </td>
                        <td className="py-2">
                          <button onClick={() => removeRule(item.id)} className="text-zinc-300 hover:text-rose-500 transition-colors"><Trash2 size={12} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button onClick={addRule} className="mt-4 inline-flex items-center gap-1.5 body-font text-xs text-zinc-500 hover:text-zinc-700 border border-dashed border-zinc-300 rounded-lg px-3 py-2 w-full justify-center">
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

          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
              {(["behaviour", "permissions"] as const).map((tab) => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 body-font text-sm font-semibold transition-colors ${activeTab === tab ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50"}`}
                >
                  {tab === "behaviour" ? "Behaviour Points" : "Permissions"}
                </button>
              ))}
            </div>
            {activeTab === "behaviour" && (
              <button onClick={() => { setView("rubric"); setEditingRubric(false); }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
              >
                <Shield size={13} /> Sanctions Rubric
              </button>
            )}
          </div>

          {/* ══════════════════════════════════════ BEHAVIOUR TAB ══ */}
          {activeTab === "behaviour" && (
            <div className="space-y-5">
              {/* Global search */}
              <div className="relative">
                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                <input
                  type="text" value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setSearchExpandedId(null); }}
                  placeholder="Search student by name across all records…"
                  className="w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-10 py-2.5 body-font text-sm outline-none text-zinc-700 placeholder-zinc-400 focus:border-zinc-400"
                />
                {searchQuery && (
                  <button onClick={() => { setSearchQuery(""); setSearchExpandedId(null); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600">
                    <X size={13} />
                  </button>
                )}
              </div>

              {searchQuery.trim() && (
                <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                  <p className="body-font text-xs text-zinc-500 mb-3">
                    {searchResults.length === 0 ? `No students found for "${searchQuery}"` : `${searchResults.length} student${searchResults.length > 1 ? "s" : ""} found`}
                  </p>
                  {searchResults.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full body-font text-sm text-left">
                        <thead>
                          <tr className="text-zinc-400">
                            <th className="px-4 py-2.5 font-medium">Name</th>
                            <th className="px-4 py-2.5 font-medium w-44">Points</th>
                            <th className="px-4 py-2.5 font-medium w-20 text-center">Incidents</th>
                            <th className="px-4 py-2.5 font-medium">Status</th>
                            <th className="px-4 py-2.5 w-6" />
                          </tr>
                        </thead>
                        <tbody>
                          {searchResults.map(({ studentId, studentName, pts, records }) => {
                            const status = behaviourStatus(pts);
                            const isExp = searchExpandedId === studentId;
                            return (
                              <Fragment key={studentId}>
                                <tr className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors cursor-pointer" onClick={() => setSearchExpandedId(isExp ? null : studentId)}>
                                  <td className="px-4 py-3 font-semibold text-[#1A1020]">{studentName}</td>
                                  <td className="px-4 py-3"><PointsBar pts={pts} /></td>
                                  <td className="px-4 py-3 text-center"><span className="body-font text-xs font-semibold text-zinc-600">{records.length}</span></td>
                                  <td className="px-4 py-3"><span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${status.classes}`}>{status.label}</span></td>
                                  <td className="px-4 py-3 text-zinc-400">{isExp ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</td>
                                </tr>
                                {isExp && (
                                  <tr className="bg-zinc-50/70 border-t border-zinc-100">
                                    <td colSpan={5} className="px-6 py-3">
                                      <IncidentDetailTable records={records} onResolve={openResolveDialog} />
                                    </td>
                                  </tr>
                                )}
                              </Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </SketchCard>
              )}

              {/* Classroom selector */}
              <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                <div className="flex items-center justify-between mb-4">
                  <p className="body-font text-xs font-semibold text-zinc-500 uppercase tracking-wide">Select Classroom</p>
                  {selectedGradeId && (
                    <button onClick={clearSelection} className="inline-flex items-center gap-1 body-font text-xs text-zinc-400 hover:text-zinc-600">
                      <X size={11} /> Clear
                    </button>
                  )}
                </div>
                {isLoadingTree ? (
                  <p className="body-font text-xs text-zinc-400">Loading...</p>
                ) : (
                  <div className="space-y-3">
                    {grades.length > 0 && (
                      <GradeLevelPills
                        grades={grades}
                        value={selectedGradeId ?? ""}
                        onChange={(id) => {
                          const g = grades.find((x) => x.id === id);
                          if (g) handleGradeSelect(g);
                        }}
                      />
                    )}
                    {selectedGradeId && sections.length > 1 && (
                      <SelectorRow label="Class">
                        {sections.map((s) => (
                          <PillButton key={s.id} label={s.name} active={selectedSectionId === s.id} onClick={() => setSelectedSectionId(s.id)} />
                        ))}
                      </SelectorRow>
                    )}
                    {selectedSection && (
                      <div className="mt-1 flex items-center gap-2 rounded-xl bg-zinc-50 border border-zinc-100 px-3 py-2">
                        <span className="body-font text-xs text-zinc-500">Viewing:</span>
                        <span className="body-font text-xs font-semibold text-[#1A1020]">
                          {selectedGrade?.name ?? ""}{selectedSection.name}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </SketchCard>

              {!selectedSectionId ? (
                <SketchCard className="rounded-xl bg-white border border-zinc-200/70 p-10">
                  <div className="flex flex-col items-center justify-center text-center">
                    <Shield size={20} className="text-zinc-400" />
                    <p className="mt-2 text-sm font-semibold text-zinc-700">No classroom selected</p>
                    <p className="mt-1 text-xs text-zinc-500">Choose a grade above to view behaviour records.</p>
                  </div>
                </SketchCard>
              ) : (
                <div className="space-y-4">
                  <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <SketchCard className="rounded-xl bg-white p-4"><p className="body-font text-xs text-zinc-400">Students</p><p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{bSummary.total}</p></SketchCard>
                    <SketchCard className="rounded-xl bg-white p-4"><p className="body-font text-xs text-zinc-400">Avg Points</p><p className={`atlas-font mt-1 text-2xl font-black ${bSummary.avg >= 80 ? "text-emerald-700" : bSummary.avg >= 60 ? "text-amber-700" : "text-rose-700"}`}>{bSummary.avg}</p></SketchCard>
                    <SketchCard className="rounded-xl bg-white p-4"><p className="body-font text-xs text-zinc-400">On Warning</p><p className="atlas-font mt-1 text-2xl font-black text-amber-700">{bSummary.warnings}</p></SketchCard>
                    <SketchCard className="rounded-xl bg-white p-4"><p className="body-font text-xs text-zinc-400">Serious</p><p className="atlas-font mt-1 text-2xl font-black text-rose-700">{bSummary.serious}</p></SketchCard>
                  </section>

                  <div className="flex justify-end">
                    <button onClick={() => setShowIncidentForm((v) => !v)} className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
                      <Plus size={13} /> Log Incident
                    </button>
                  </div>

                  {showIncidentForm && (
                    <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                      <p className="body-font text-xs font-semibold text-zinc-700 mb-3">New Incident</p>
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        <div>
                          <label className="body-font text-xs text-zinc-500">Student</label>
                          <div className="mt-1">
                            <SearchCombobox
                              items={sectionStudents}
                              value={incDraft.studentId}
                              onSelect={(id) => setIncDraft((d) => ({ ...d, studentId: id }))}
                              getId={(s) => s.id}
                              getLabel={(s) => s.name}
                              placeholder="Search student by name…"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="body-font text-xs text-zinc-500">Rule / Reward</label>
                          <div className="mt-1">
                            <SearchCombobox
                              items={rubric}
                              value={incDraft.rubricItemId}
                              onSelect={(id) => setIncDraft((d) => ({ ...d, rubricItemId: id }))}
                              getId={(r) => r.id}
                              getLabel={(r) => r.name}
                              getSublabel={(r) => `${r.category} · ${r.points > 0 ? "+" : ""}${r.points} pts`}
                              placeholder="Search rule or reward…"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="body-font text-xs text-zinc-500">Date</label>
                          <input type="date" value={incDraft.date} onChange={(e) => setIncDraft((d) => ({ ...d, date: e.target.value }))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700" />
                        </div>
                        <div className="sm:col-span-2 xl:col-span-3">
                          <label className="body-font text-xs text-zinc-500">Notes</label>
                          <input type="text" value={incDraft.notes} onChange={(e) => setIncDraft((d) => ({ ...d, notes: e.target.value }))} placeholder="Optional notes…" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end gap-2">
                        <button onClick={() => setShowIncidentForm(false)} className="body-font text-xs text-zinc-400 border border-zinc-200 rounded-lg px-3 py-1.5 hover:text-zinc-600">Cancel</button>
                        <button onClick={logIncident} disabled={incSubmitting || !incDraft.studentId || !incDraft.rubricItemId} className="body-font text-xs text-white bg-[#1A1020] rounded-lg px-3 py-1.5 disabled:opacity-60">
                          {incSubmitting ? "Logging..." : "Log Incident"}
                        </button>
                      </div>
                    </SketchCard>
                  )}

                  {isLoadingConduct ? (
                    <TableSkeleton columns={6} />
                  ) : studentData.length === 0 ? (
                    <SketchCard className="bg-white border border-zinc-200/70 rounded-lg p-8 text-center">
                      <p className="body-font text-sm text-zinc-400">No conduct records found.</p>
                    </SketchCard>
                  ) : (
                    <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50/60 px-3 py-2">
                        <span className="body-font text-sm font-semibold text-[#1A1020]">{selectedGrade?.name ?? ""}{selectedSection?.name}</span>
                        <span className="body-font text-xs text-zinc-500">Term behaviour record · baseline {BASELINE} pts</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full body-font text-sm text-left">
                          <thead>
                            <tr className="text-zinc-400">
                              <th className="px-4 py-2.5 font-medium">Name</th>
                              <th className="px-4 py-2.5 font-medium w-44">Points</th>
                              <th className="px-4 py-2.5 font-medium w-20 text-center">Incidents</th>
                              <th className="px-4 py-2.5 font-medium">Status</th>
                              <th className="px-4 py-2.5 w-6" />
                            </tr>
                          </thead>
                          <tbody>
                            {studentData.map(({ studentId, studentName, pts, records }) => {
                              const status = behaviourStatus(pts);
                              const isExp = expandedStudentId === studentId;
                              return (
                                <Fragment key={studentId}>
                                  <tr className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors cursor-pointer" onClick={() => setExpandedStudentId(isExp ? null : studentId)}>
                                    <td className="px-4 py-3 font-semibold text-[#1A1020]">{studentName}</td>
                                    <td className="px-4 py-3"><PointsBar pts={pts} /></td>
                                    <td className="px-4 py-3 text-center"><span className="body-font text-xs font-semibold text-zinc-600">{records.length}</span></td>
                                    <td className="px-4 py-3"><span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${status.classes}`}>{status.label}</span></td>
                                    <td className="px-4 py-3 text-zinc-400">{isExp ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</td>
                                  </tr>
                                  {isExp && (
                                    <tr className="bg-zinc-50/70 border-t border-zinc-100">
                                      <td colSpan={5} className="px-6 py-3">
                                        <IncidentDetailTable records={records} onResolve={openResolveDialog} />
                                      </td>
                                    </tr>
                                  )}
                                </Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </SketchCard>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════ PERMISSIONS TAB ══ */}
          {activeTab === "permissions" && (
            <div className="space-y-4">
              <div className="relative">
                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                <input
                  type="text" value={permSearchQuery} onChange={(e) => setPermSearchQuery(e.target.value)}
                  placeholder="Search student by name…"
                  className="w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-10 py-2.5 body-font text-sm outline-none text-zinc-700 placeholder-zinc-400 focus:border-zinc-400"
                />
                {permSearchQuery && (
                  <button onClick={() => setPermSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"><X size={13} /></button>
                )}
              </div>

              {/* Classroom filter for permissions */}
              <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                <div className="flex items-center justify-between mb-4">
                  <p className="body-font text-xs font-semibold text-zinc-500 uppercase tracking-wide">Filter by Classroom</p>
                  {selectedGradeId && (
                    <button onClick={clearSelection} className="inline-flex items-center gap-1 body-font text-xs text-zinc-400 hover:text-zinc-600"><X size={11} /> Clear</button>
                  )}
                </div>
                {isLoadingTree ? (
                  <p className="body-font text-xs text-zinc-400">Loading...</p>
                ) : (
                  <div className="space-y-3">
                    {grades.length > 0 && (
                      <SelectorRow label="Grade">
                        {grades.map((g) => <PillButton key={g.id} label={g.name} active={selectedGradeId === g.id} onClick={() => handleGradeSelect(g)} />)}
                      </SelectorRow>
                    )}
                    {selectedGradeId && sections.length > 1 && (
                      <SelectorRow label="Class">
                        {sections.map((s) => <PillButton key={s.id} label={s.name} active={selectedSectionId === s.id} onClick={() => setSelectedSectionId(s.id)} />)}
                      </SelectorRow>
                    )}
                    {selectedSection ? (
                      <div className="mt-1 flex items-center gap-2 rounded-xl bg-zinc-50 border border-zinc-100 px-3 py-2">
                        <span className="body-font text-xs text-zinc-500">Viewing:</span>
                        <span className="body-font text-xs font-semibold text-[#1A1020]">{selectedSection.name}</span>
                      </div>
                    ) : (
                      <p className="body-font text-xs text-zinc-400 italic">No classroom selected — showing all permissions.</p>
                    )}
                  </div>
                )}
              </SketchCard>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="body-font text-xs text-zinc-500">Status</label>
                  <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
                    {(["All", "PENDING", "APPROVED", "REJECTED", "EXPIRED"] as const).map((s) => (
                      <button key={s} onClick={() => setPermStatusFilter(s)}
                        className={`px-3 py-2 body-font text-xs font-semibold transition-colors ${permStatusFilter === s ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50"}`}
                      >{s === "All" ? "All" : PERMISSION_STATUS_LABEL[s]}</button>
                    ))}
                  </div>
                </div>
                <div className="ml-auto">
                  <button onClick={() => setShowPermForm((v) => !v)} className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
                    <Plus size={13} /> Log Request
                  </button>
                </div>
              </div>

              {showPermForm && (
                <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                  <p className="body-font text-xs font-semibold text-zinc-700 mb-3">Log Permission Request</p>
                  {!selectedSectionId ? (
                    <p className="body-font text-xs text-zinc-400 italic">
                      Select a classroom above first to choose a student.
                    </p>
                  ) : (
                    <>
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        <div>
                          <label className="body-font text-xs text-zinc-500">Student</label>
                          <select value={permDraft.studentId} onChange={(e) => setPermDraft((d) => ({ ...d, studentId: e.target.value }))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700">
                            <option value="">Select student</option>
                            {sectionStudents.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="body-font text-xs text-zinc-500">Type</label>
                          <select value={permDraft.permissionType} onChange={(e) => setPermDraft((d) => ({ ...d, permissionType: e.target.value as PermissionType }))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700">
                            {PERMISSION_TYPE_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                          </select>
                        </div>
                        <div />
                        <div>
                          <label className="body-font text-xs text-zinc-500">From date</label>
                          <input type="date" value={permDraft.fromDate} onChange={(e) => setPermDraft((d) => ({ ...d, fromDate: e.target.value }))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700" />
                        </div>
                        <div>
                          <label className="body-font text-xs text-zinc-500">To date</label>
                          <input type="date" value={permDraft.toDate} onChange={(e) => setPermDraft((d) => ({ ...d, toDate: e.target.value }))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700" />
                        </div>
                        <div className="sm:col-span-2 xl:col-span-3">
                          <label className="body-font text-xs text-zinc-500">Reason</label>
                          <input type="text" value={permDraft.reason} onChange={(e) => setPermDraft((d) => ({ ...d, reason: e.target.value }))} placeholder="State the reason for this request" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
                        </div>
                        {permDraft.permissionType === "RECURRING" && (
                          <div className="sm:col-span-2 xl:col-span-3">
                            <div className="flex items-center justify-between">
                              <label className="body-font text-xs text-zinc-500">Days of week <span className="text-red-400">*</span></label>
                              <button
                                type="button"
                                onClick={() => setPermDraft((d) => ({ ...d, scheduleDays: [...WEEKDAYS] }))}
                                className="body-font text-[11px] font-semibold text-[#427AB5] hover:underline"
                              >
                                Mon–Fri
                              </button>
                            </div>
                            <div className="mt-1.5 flex flex-wrap gap-2">
                              {DAYS_OF_WEEK.map((day) => {
                                const active = permDraft.scheduleDays.includes(day.value);
                                return (
                                  <button
                                    key={day.value}
                                    type="button"
                                    onClick={() =>
                                      setPermDraft((d) => ({ ...d, scheduleDays: toggleScheduleDay(d.scheduleDays, day.value) }))
                                    }
                                    className={`rounded-lg border px-3 py-1.5 body-font text-xs font-semibold transition-colors ${
                                      active
                                        ? "border-[#427AB5] bg-[#427AB5] text-white"
                                        : "border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50"
                                    }`}
                                  >
                                    {day.label}
                                  </button>
                                );
                              })}
                            </div>
                            {permDraft.scheduleDays.length === 0 && (
                              <p className="mt-1.5 body-font text-[11px] text-amber-600">Select at least one day for a recurring permission.</p>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="mt-4 flex justify-end gap-2">
                        <button onClick={() => setShowPermForm(false)} className="body-font text-xs text-zinc-400 border border-zinc-200 rounded-lg px-3 py-1.5 hover:text-zinc-600">Cancel</button>
                        <button onClick={logPermission} disabled={permSubmitting || !permDraft.studentId || !permDraft.reason || (permDraft.permissionType === "RECURRING" && permDraft.scheduleDays.length === 0)} className="body-font text-xs text-white bg-[#1A1020] rounded-lg px-3 py-1.5 disabled:opacity-60">
                          {permSubmitting ? "Submitting..." : "Submit Request"}
                        </button>
                      </div>
                    </>
                  )}
                </SketchCard>
              )}

              <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                {!isLoadingPerms && (
                  <div className="mb-3 flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50/60 px-3 py-2">
                    <span className="body-font text-xs text-zinc-500">
                      Showing <span className="font-semibold text-[#1A1020]">{filteredPermissions.length}</span>
                      {filteredPermissions.length !== permissions.length && (
                        <> of {permissions.length}</>
                      )}{" "}
                      request{permissions.length === 1 ? "" : "s"}
                      {(permStatusFilter !== "All" || selectedSectionId || permSearchQuery.trim()) && (
                        <span className="text-zinc-400"> · filtered</span>
                      )}
                    </span>
                    {(permStatusFilter !== "All" || selectedSectionId || permSearchQuery.trim()) && (
                      <button
                        onClick={() => {
                          setPermStatusFilter("All");
                          setPermSearchQuery("");
                          clearSelection();
                        }}
                        className="inline-flex items-center gap-1 body-font text-xs text-zinc-400 hover:text-zinc-600"
                      >
                        <X size={11} /> Clear filters
                      </button>
                    )}
                  </div>
                )}
                {isLoadingPerms ? (
                  <TableSkeleton columns={6} />
                ) : filteredPermissions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <Users size={20} className="text-zinc-400" />
                    <p className="mt-2 text-sm font-semibold text-zinc-700">No requests found</p>
                    <p className="mt-1 text-xs text-zinc-500">Try adjusting the filters or log a new request.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full body-font text-sm text-left">
                      <thead>
                        <tr className="text-zinc-400">
                          <th className="px-4 py-2.5 font-medium">Student</th>
                          <th className="px-4 py-2.5 font-medium">Class</th>
                          <th className="px-4 py-2.5 font-medium">Type</th>
                          <th className="px-4 py-2.5 font-medium">Dates</th>
                          <th className="px-4 py-2.5 font-medium">Reason</th>
                          <th className="px-4 py-2.5 font-medium">Requested by</th>
                          <th className="px-4 py-2.5 font-medium">Status</th>
                          <th className="px-4 py-2.5 font-medium">Approved by</th>
                          <th className="px-4 py-2.5" />
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPermissions.map((perm) => (
                          <tr key={perm.id} className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors text-[#1A1020]">
                            <td className="px-4 py-3 font-semibold">{perm.studentName}</td>
                            <td className="px-4 py-3 text-zinc-600">{perm.sectionName}</td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs font-semibold text-zinc-600">
                                {perm.permissionType === "RECURRING" ? "Recurring" : "One-Time"}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-zinc-600 whitespace-nowrap">{fmtDate(perm.fromDate)} → {fmtDate(perm.toDate)}</td>
                            <td className="px-4 py-3 text-zinc-500 max-w-52 truncate" title={perm.reason}>{perm.reason}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${REQUESTED_BY_CONFIG[perm.requestedBy].classes}`}>
                                {REQUESTED_BY_CONFIG[perm.requestedBy].label}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${permStatusClasses(perm.status)}`}>{PERMISSION_STATUS_LABEL[perm.status]}</span>
                            </td>
                            <td className="px-4 py-3 text-zinc-400 text-xs">{perm.approvedBy ?? "—"}</td>
                            <td className="px-4 py-3">
                              <div className="flex gap-1.5">
                                <button onClick={() => setViewingPermission(perm)} className="inline-flex items-center gap-1 body-font text-[11px] font-semibold text-zinc-500 border border-zinc-200 bg-white rounded-lg px-2 py-1 hover:bg-zinc-50 transition-colors">
                                  <Eye size={11} /> View
                                </button>
                                {perm.status === "PENDING" && (
                                  <>
                                    <button onClick={() => approvePermission(perm.id)} className="body-font text-[11px] font-semibold text-emerald-700 border border-emerald-200 bg-emerald-50 rounded-lg px-2 py-1 hover:bg-emerald-100 transition-colors">Approve</button>
                                    <button onClick={() => denyPermission(perm.id)} className="body-font text-[11px] font-semibold text-rose-700 border border-rose-200 bg-rose-50 rounded-lg px-2 py-1 hover:bg-rose-100 transition-colors">Reject</button>
                                  </>
                                )}
                              </div>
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

          {/* ── Permission detail modal ─────────────────────────────────── */}
          {viewingPermission && (
            <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 p-4 sm:p-8">
              <SketchCard className="w-full max-w-lg rounded-2xl bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="atlas-font text-base font-black text-[#1A1020]">Permission Request</h3>
                  <button onClick={() => setViewingPermission(null)} className="text-zinc-400 hover:text-zinc-600">
                    <X size={16} />
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="body-font text-sm font-semibold text-[#1A1020]">{viewingPermission.studentName}</p>
                      <p className="body-font text-xs text-zinc-500">{viewingPermission.sectionName}</p>
                    </div>
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${permStatusClasses(viewingPermission.status)}`}>
                      {PERMISSION_STATUS_LABEL[viewingPermission.status]}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-zinc-50 border border-zinc-100 p-3">
                    <div>
                      <p className="body-font text-[11px] text-zinc-400 uppercase tracking-wide">Type</p>
                      <p className="body-font text-sm text-zinc-700">{viewingPermission.permissionType === "RECURRING" ? "Recurring" : "One-Time"}</p>
                    </div>
                    {viewingPermission.permissionType === "RECURRING" && (
                      <div className="col-span-2">
                        <p className="body-font text-[11px] text-zinc-400 uppercase tracking-wide">Repeats on</p>
                        <p className="body-font text-sm text-zinc-700">
                          {viewingPermission.schedule?.days && viewingPermission.schedule.days.length > 0
                            ? viewingPermission.schedule.days
                                .slice()
                                .sort((a, b) => a - b)
                                .map((d) => DAYS_OF_WEEK.find((x) => x.value === d)?.label ?? String(d))
                                .join(", ")
                            : "—"}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="body-font text-[11px] text-zinc-400 uppercase tracking-wide">Requested by</p>
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${REQUESTED_BY_CONFIG[viewingPermission.requestedBy].classes}`}>
                        {REQUESTED_BY_CONFIG[viewingPermission.requestedBy].label}
                      </span>
                    </div>
                    <div>
                      <p className="body-font text-[11px] text-zinc-400 uppercase tracking-wide">From</p>
                      <p className="body-font text-sm text-zinc-700">{fmtDate(viewingPermission.fromDate)}</p>
                    </div>
                    <div>
                      <p className="body-font text-[11px] text-zinc-400 uppercase tracking-wide">To</p>
                      <p className="body-font text-sm text-zinc-700">{fmtDate(viewingPermission.toDate)}</p>
                    </div>
                    {viewingPermission.approvedBy && (
                      <div className="col-span-2">
                        <p className="body-font text-[11px] text-zinc-400 uppercase tracking-wide">Approved / Rejected by</p>
                        <p className="body-font text-sm text-zinc-700">{viewingPermission.approvedBy}</p>
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="body-font text-[11px] text-zinc-400 uppercase tracking-wide mb-1">Reason</p>
                    <p className="body-font text-sm text-zinc-700 whitespace-pre-wrap rounded-xl border border-zinc-100 bg-white p-3">
                      {viewingPermission.reason || "—"}
                    </p>
                  </div>

                  {viewingPermission.remarks && (
                    <div>
                      <p className="body-font text-[11px] text-zinc-400 uppercase tracking-wide mb-1">Remarks</p>
                      <p className="body-font text-sm text-zinc-700 whitespace-pre-wrap rounded-xl border border-zinc-100 bg-white p-3">
                        {viewingPermission.remarks}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex justify-end gap-2">
                  {viewingPermission.status === "PENDING" && (
                    <>
                      <button
                        onClick={() => { denyPermission(viewingPermission.id); setViewingPermission(null); }}
                        className="body-font text-xs font-semibold text-rose-700 border border-rose-200 bg-rose-50 rounded-lg px-3 py-1.5 hover:bg-rose-100 transition-colors"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => { approvePermission(viewingPermission.id); setViewingPermission(null); }}
                        className="body-font text-xs font-semibold text-emerald-700 border border-emerald-200 bg-emerald-50 rounded-lg px-3 py-1.5 hover:bg-emerald-100 transition-colors"
                      >
                        Approve
                      </button>
                    </>
                  )}
                  <button onClick={() => setViewingPermission(null)} className="body-font text-xs text-zinc-400 border border-zinc-200 rounded-lg px-3 py-1.5 hover:text-zinc-600">
                    Close
                  </button>
                </div>
              </SketchCard>
            </div>
          )}
        </>
      )}

      {resolvingRecord && (
        <div
          className="fixed inset-0 z-60 flex items-start justify-center overflow-y-auto bg-black/35 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resolve-case-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeResolveDialog();
          }}
        >
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="resolve-case-title"
                  className="atlas-font text-base font-black text-[#1A1020]"
                >
                  Resolve discipline case
                </h2>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  Record the outcome before closing this incident.
                </p>
              </div>
              <button
                type="button"
                onClick={closeResolveDialog}
                disabled={resolveSubmitting}
                aria-label="Close resolve case dialog"
                className="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 disabled:opacity-50"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-zinc-100 bg-zinc-50 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="body-font text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
                  {severityLabel(resolvingRecord.severity)}
                </span>
                <span className="text-zinc-300">·</span>
                <span className="body-font text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
                  {SANCTION_LABEL[resolvingRecord.type]?.label ?? resolvingRecord.type}
                </span>
              </div>
              <p className="body-font mt-1 text-sm font-semibold text-zinc-700">
                {resolvingRecord.description}
              </p>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="resolution-notes"
                  className="body-font text-xs font-semibold text-zinc-600"
                >
                  Resolution notes <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="resolution-notes"
                  value={resolveDraft.resolutionNotes}
                  onChange={(event) =>
                    setResolveDraft((draft) => ({
                      ...draft,
                      resolutionNotes: event.target.value,
                    }))
                  }
                  rows={4}
                  autoFocus
                  placeholder="Describe how the case was concluded…"
                  className="body-font mt-1.5 w-full resize-y rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none placeholder:text-zinc-300 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
              <div>
                <label
                  htmlFor="action-taken"
                  className="body-font text-xs font-semibold text-zinc-600"
                >
                  Final action taken
                </label>
                <input
                  id="action-taken"
                  type="text"
                  value={resolveDraft.actionTaken}
                  onChange={(event) =>
                    setResolveDraft((draft) => ({
                      ...draft,
                      actionTaken: event.target.value,
                    }))
                  }
                  placeholder="e.g. Parent meeting completed"
                  className="body-font mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none placeholder:text-zinc-300 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </div>

            {resolveError ? (
              <p
                className="body-font mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700"
                role="alert"
              >
                {resolveError}
              </p>
            ) : null}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeResolveDialog}
                disabled={resolveSubmitting}
                className="body-font rounded-lg border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-500 transition-colors hover:bg-zinc-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={resolveIncident}
                disabled={
                  resolveSubmitting || !resolveDraft.resolutionNotes.trim()
                }
                className="body-font inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CheckCircle2 size={13} />
                {resolveSubmitting ? "Resolving…" : "Resolve case"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
