"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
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
import GradeLevelPills from "@/components/admin/academics/shared/GradeLevelPills";
import SketchCard from "@/components/admin/common/SketchCard";
import { api } from "@/lib/api";
import { getGrades, getSections, type Grade, type Section } from "@/lib/classrooms";
import type { ConductRecord } from "@/lib/conduct";

// ─── Types ───────────────────────────────────────────────────────────────────

type RubricCategory = "Misconduct" | "Academic" | "Reward";

type RubricItem = {
  id: string;
  name: string;
  description: string;
  points: number;
  category: RubricCategory;
};

type PermissionType = "Early exit" | "Late arrival" | "Absent period" | "Medical" | "School trip";
type PermissionStatus = "Pending" | "Approved" | "Denied";

type PermissionRequest = {
  id: string;
  studentId: string;
  studentName: string;
  sectionId: string;
  sectionName: string;
  type: PermissionType;
  date: string;
  reason: string;
  status: PermissionStatus;
  approvedBy?: string;
  notes?: string;
};

type ApiPermission = {
  id: string;
  studentId: string;
  studentName?: string;
  sectionId?: string;
  sectionName?: string;
  type?: string;
  date?: string;
  reason?: string;
  status?: string;
  approvedBy?: string;
  notes?: string;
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

const PERMISSION_TYPES: PermissionType[] = ["Early exit", "Late arrival", "Absent period", "Medical", "School trip"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function behaviourStatus(pts: number): { label: string; classes: string } {
  if (pts >= 95) return { label: "Excellent", classes: "border-emerald-200 bg-emerald-50 text-emerald-700" };
  if (pts >= 80) return { label: "Good", classes: "border-green-200 bg-green-50 text-green-700" };
  if (pts >= 60) return { label: "Warning", classes: "border-amber-200 bg-amber-50 text-amber-700" };
  return { label: "Serious", classes: "border-rose-200 bg-rose-50 text-rose-700" };
}

function permStatusClasses(s: PermissionStatus) {
  if (s === "Approved") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (s === "Denied") return "border-rose-200 bg-rose-50 text-rose-700";
  return "border-amber-200 bg-amber-50 text-amber-700";
}

function fmtDate(d: string) {
  return new Date(`${d}T00:00:00`).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
}

function mapPermStatus(s?: string): PermissionStatus {
  if (s === "APPROVED") return "Approved";
  if (s === "DENIED" || s === "REJECTED") return "Denied";
  return "Pending";
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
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
  const [incDraft, setIncDraft] = useState({ studentId: "", rubricItemId: "", date: todayIso(), notes: "", reportedBy: "" });
  const [incSubmitting, setIncSubmitting] = useState(false);
  const [sectionStudents, setSectionStudents] = useState<{ id: string; name: string }[]>([]);

  // ── Permissions ───────────────────────────────────────────────────────────
  const [permissions, setPermissions] = useState<PermissionRequest[]>([]);
  const [isLoadingPerms, setIsLoadingPerms] = useState(false);
  const [showPermForm, setShowPermForm] = useState(false);
  const [permStatusFilter, setPermStatusFilter] = useState<"All" | PermissionStatus>("All");
  const [permSearchQuery, setPermSearchQuery] = useState("");
  const [permDraft, setPermDraft] = useState({ studentName: "", sectionId: "", type: "Early exit" as PermissionType, date: todayIso(), reason: "" });
  const [permSubmitting, setPermSubmitting] = useState(false);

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

  // ── Load permissions ──────────────────────────────────────────────────────
  useEffect(() => {
    if (activeTab !== "permissions") return;
    setIsLoadingPerms(true);
    api.get<ApiPermission[]>("/permissions", { page: 1, limit: 200 })
      .then((res) => {
        const raw = (res as unknown as { data: ApiPermission[] }).data ?? [];
        const mapped: PermissionRequest[] = raw.map((p) => ({
          id: p.id,
          studentId: p.studentId,
          studentName: p.studentName ?? "—",
          sectionId: p.sectionId ?? "",
          sectionName: p.sectionName ?? "—",
          type: (p.type as PermissionType) ?? "Medical",
          date: p.date ?? todayIso(),
          reason: p.reason ?? "",
          status: mapPermStatus(p.status),
          approvedBy: p.approvedBy,
          notes: p.notes,
        }));
        setPermissions(mapped);
      })
      .catch(() => setPermissions([]))
      .finally(() => setIsLoadingPerms(false));
  }, [activeTab]);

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
        incidentType: rule.points < 0 ? "WARNING" : "OTHER",
        incidentDescription: reason,
        incidentDate: incDraft.date,
        severity: Math.abs(rule.points) >= 10 ? "HIGH" : Math.abs(rule.points) >= 5 ? "MEDIUM" : "LOW",
        reportedBy: incDraft.reportedBy || undefined,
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
      setIncDraft({ studentId: "", rubricItemId: "", date: todayIso(), notes: "", reportedBy: "" });
      setShowIncidentForm(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to log incident.");
    } finally {
      setIncSubmitting(false);
    }
  }

  // ── Permission handlers ───────────────────────────────────────────────────
  async function approvePermission(id: string) {
    try {
      await api.post(`/permissions/${id}/approve`);
      setPermissions((prev) => prev.map((p) => p.id === id ? { ...p, status: "Approved", approvedBy: "Admin" } : p));
    } catch { /* ignore */ }
  }

  async function denyPermission(id: string) {
    try {
      await api.post(`/permissions/${id}/reject`);
      setPermissions((prev) => prev.map((p) => p.id === id ? { ...p, status: "Denied" } : p));
    } catch { /* ignore */ }
  }

  async function logPermission() {
    if (!permDraft.studentName || !permDraft.reason) return;
    setPermSubmitting(true);
    try {
      await api.post("/permissions", {
        studentName: permDraft.studentName,
        sectionId: permDraft.sectionId || undefined,
        type: permDraft.type,
        date: permDraft.date,
        reason: permDraft.reason,
      });
      // Refresh
      const res = await api.get<ApiPermission[]>("/permissions", { page: 1, limit: 200 });
      const raw = (res as unknown as { data: ApiPermission[] }).data ?? [];
      setPermissions(raw.map((p) => ({
        id: p.id, studentId: p.studentId, studentName: p.studentName ?? "—",
        sectionId: p.sectionId ?? "", sectionName: p.sectionName ?? "—",
        type: (p.type as PermissionType) ?? "Medical", date: p.date ?? todayIso(),
        reason: p.reason ?? "", status: mapPermStatus(p.status), approvedBy: p.approvedBy, notes: p.notes,
      })));
      setPermDraft({ studentName: "", sectionId: "", type: "Early exit", date: todayIso(), reason: "" });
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
                                      {records.length === 0 ? (
                                        <p className="body-font text-xs text-zinc-400 italic py-1">No incidents recorded.</p>
                                      ) : (
                                        <table className="w-full body-font text-xs text-left">
                                          <thead><tr className="text-zinc-400">
                                            <th className="pr-6 py-1 font-medium">Date</th>
                                            <th className="pr-6 py-1 font-medium">Description</th>
                                            <th className="pr-6 py-1 font-medium">Severity</th>
                                            <th className="py-1 font-medium">Status</th>
                                          </tr></thead>
                                          <tbody>
                                            {records.map((rec) => (
                                              <tr key={rec.id} className="border-t border-zinc-200">
                                                <td className="pr-6 py-2 text-zinc-500">{fmtDate(rec.incidentDate)}</td>
                                                <td className="pr-6 py-2 font-semibold text-zinc-700">{rec.incidentDescription}</td>
                                                <td className="pr-6 py-2 text-zinc-500">{rec.severity}</td>
                                                <td className="py-2 text-zinc-400">{rec.incidentStatus}</td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      )}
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
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <div>
                          <label className="body-font text-xs text-zinc-500">Student</label>
                          <select value={incDraft.studentId} onChange={(e) => setIncDraft((d) => ({ ...d, studentId: e.target.value }))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700">
                            <option value="">Select student</option>
                            {sectionStudents.map((s) => (
                              <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="body-font text-xs text-zinc-500">Rule / Reward</label>
                          <select value={incDraft.rubricItemId} onChange={(e) => setIncDraft((d) => ({ ...d, rubricItemId: e.target.value }))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700">
                            <option value="">Select rule</option>
                            {rubric.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.points > 0 ? "+" : ""}{r.points} pts)</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="body-font text-xs text-zinc-500">Date</label>
                          <input type="date" value={incDraft.date} onChange={(e) => setIncDraft((d) => ({ ...d, date: e.target.value }))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700" />
                        </div>
                        <div>
                          <label className="body-font text-xs text-zinc-500">Reported by</label>
                          <input type="text" value={incDraft.reportedBy} onChange={(e) => setIncDraft((d) => ({ ...d, reportedBy: e.target.value }))} placeholder="Teacher name" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
                        </div>
                        <div className="sm:col-span-2 xl:col-span-4">
                          <label className="body-font text-xs text-zinc-500">Notes</label>
                          <input type="text" value={incDraft.notes} onChange={(e) => setIncDraft((d) => ({ ...d, notes: e.target.value }))} placeholder="Optional notes…" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end gap-2">
                        <button onClick={() => setShowIncidentForm(false)} className="body-font text-xs text-zinc-400 border border-zinc-200 rounded-lg px-3 py-1.5 hover:text-zinc-600">Cancel</button>
                        <button onClick={logIncident} disabled={incSubmitting} className="body-font text-xs text-white bg-[#1A1020] rounded-lg px-3 py-1.5 disabled:opacity-60">
                          {incSubmitting ? "Logging..." : "Log Incident"}
                        </button>
                      </div>
                    </SketchCard>
                  )}

                  {isLoadingConduct ? (
                    <p className="body-font text-xs text-zinc-400">Loading...</p>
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
                                        {records.length === 0 ? (
                                          <p className="body-font text-xs text-zinc-400 italic py-1">No incidents recorded for this student.</p>
                                        ) : (
                                          <table className="w-full body-font text-xs text-left">
                                            <thead><tr className="text-zinc-400">
                                              <th className="pr-6 py-1 font-medium">Date</th>
                                              <th className="pr-6 py-1 font-medium">Description</th>
                                              <th className="pr-6 py-1 font-medium">Severity</th>
                                              <th className="py-1 font-medium">Status</th>
                                            </tr></thead>
                                            <tbody>
                                              {records.map((rec) => (
                                                <tr key={rec.id} className="border-t border-zinc-200">
                                                  <td className="pr-6 py-2 text-zinc-500">{fmtDate(rec.incidentDate)}</td>
                                                  <td className="pr-6 py-2 font-semibold text-zinc-700">{rec.incidentDescription}</td>
                                                  <td className="pr-6 py-2 text-zinc-500">{rec.severity}</td>
                                                  <td className="py-2 text-zinc-400">{rec.incidentStatus}</td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        )}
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
                    {(["All", "Pending", "Approved", "Denied"] as const).map((s) => (
                      <button key={s} onClick={() => setPermStatusFilter(s)}
                        className={`px-3 py-2 body-font text-xs font-semibold transition-colors ${permStatusFilter === s ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50"}`}
                      >{s}</button>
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
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <div>
                      <label className="body-font text-xs text-zinc-500">Student Name</label>
                      <input type="text" value={permDraft.studentName} onChange={(e) => setPermDraft((d) => ({ ...d, studentName: e.target.value }))} placeholder="Full name" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
                    </div>
                    <div>
                      <label className="body-font text-xs text-zinc-500">Classroom (Section ID)</label>
                      <select value={permDraft.sectionId} onChange={(e) => setPermDraft((d) => ({ ...d, sectionId: e.target.value }))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700">
                        <option value="">Select classroom</option>
                        {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="body-font text-xs text-zinc-500">Type</label>
                      <select value={permDraft.type} onChange={(e) => setPermDraft((d) => ({ ...d, type: e.target.value as PermissionType }))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700">
                        {PERMISSION_TYPES.map((t) => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="body-font text-xs text-zinc-500">Date</label>
                      <input type="date" value={permDraft.date} onChange={(e) => setPermDraft((d) => ({ ...d, date: e.target.value }))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="body-font text-xs text-zinc-500">Reason</label>
                      <input type="text" value={permDraft.reason} onChange={(e) => setPermDraft((d) => ({ ...d, reason: e.target.value }))} placeholder="State the reason for this request" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    <button onClick={() => setShowPermForm(false)} className="body-font text-xs text-zinc-400 border border-zinc-200 rounded-lg px-3 py-1.5 hover:text-zinc-600">Cancel</button>
                    <button onClick={logPermission} disabled={permSubmitting} className="body-font text-xs text-white bg-[#1A1020] rounded-lg px-3 py-1.5 disabled:opacity-60">
                      {permSubmitting ? "Submitting..." : "Submit Request"}
                    </button>
                  </div>
                </SketchCard>
              )}

              <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                {isLoadingPerms ? (
                  <p className="body-font text-xs text-zinc-400 py-6 text-center">Loading...</p>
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
                          <th className="px-4 py-2.5 font-medium">Date</th>
                          <th className="px-4 py-2.5 font-medium">Reason</th>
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
                              <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs font-semibold text-zinc-600">{perm.type}</span>
                            </td>
                            <td className="px-4 py-3 text-zinc-600">{fmtDate(perm.date)}</td>
                            <td className="px-4 py-3 text-zinc-500 max-w-52 truncate" title={perm.reason}>{perm.reason}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${permStatusClasses(perm.status)}`}>{perm.status}</span>
                            </td>
                            <td className="px-4 py-3 text-zinc-400 text-xs">{perm.approvedBy ?? "—"}</td>
                            <td className="px-4 py-3">
                              {perm.status === "Pending" && (
                                <div className="flex gap-1.5">
                                  <button onClick={() => approvePermission(perm.id)} className="body-font text-[11px] font-semibold text-emerald-700 border border-emerald-200 bg-emerald-50 rounded-lg px-2 py-1 hover:bg-emerald-100 transition-colors">Approve</button>
                                  <button onClick={() => denyPermission(perm.id)} className="body-font text-[11px] font-semibold text-rose-700 border border-rose-200 bg-rose-50 rounded-lg px-2 py-1 hover:bg-rose-100 transition-colors">Deny</button>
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
