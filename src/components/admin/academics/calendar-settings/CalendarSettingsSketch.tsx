"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Lock,
  Pencil,
  Plus,
  Search,
  Settings2,
  Unlock,
  Users,
  X,
  BookOpen,
  Layers,
} from "lucide-react";
import AcademicsActionButton from "@/components/admin/academics/shared/AcademicsActionButton";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";
import { api } from "@/lib/api";
import { getGrades, getSections, type Grade, type Section } from "@/lib/classrooms";

// ─── Types ────────────────────────────────────────────────────────────────────

type ApiPromotion = {
  id: string;
  name: string;
  entryYear: number;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  _count: { sections: number; students: number };
};

type ApiPromotionSection = {
  id: string;
  name: string;
  gradeId: string;
  grade: { id: string; name: string; code?: string; level: number };
  _count: { students: number };
};

type ApiPromotionDetail = ApiPromotion & {
  sections: ApiPromotionSection[];
};

type RosterStudent = {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string;
  gender?: string;
  admissionDate?: string;
};

type RosterClassroom = {
  section: { id: string; name: string; grade?: { id: string; name: string; code?: string; level: number } };
  studentCount: number;
};

type AcademicTimeline = {
  id: string;
  name: string;
  type: string;
  academicYear: string;
  term?: string | null;
  startDate: string;
  endDate: string;
  status: "DRAFT" | "ACTIVE" | "CLOSED" | "CANCELLED";
  description?: string | null;
};

type LaneStatus = "open" | "risk" | "locked" | "done";

type MilestoneItem = {
  id: string;
  title: string;
  due: string;
  assignee: string;
  status: "Not Started" | "On Track" | "At Risk" | "Overdue" | "Done";
  notes: string;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function laneTone(state: LaneStatus) {
  if (state === "open") return "bg-[#EEF4FB] text-[#406AAF]";
  if (state === "risk") return "bg-amber-100 text-amber-700";
  if (state === "locked") return "bg-emerald-100 text-emerald-700";
  return "bg-zinc-100 text-zinc-500";
}

function AssigneeChip({ name }: { name: string }) {
  const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span title={name} className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF4FB] body-font text-[10px] font-semibold text-[#406AAF]">
      {initials}
    </span>
  );
}

function MilestoneStatusDot({ status }: { status: MilestoneItem["status"] }) {
  const colors: Record<MilestoneItem["status"], string> = {
    "Not Started": "bg-zinc-300",
    "On Track": "bg-[#406AAF]",
    "At Risk": "bg-amber-500",
    "Overdue": "bg-rose-500",
    "Done": "bg-emerald-500",
  };
  return <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${colors[status]}`} />;
}

// ─── Edit Academic Year Modal ─────────────────────────────────────────────────

function SectionRosterAccordion({
  promotionId,
  classroom,
}: {
  promotionId: string;
  classroom: RosterClassroom;
}) {
  const [open, setOpen] = useState(false);
  const [students, setStudents] = useState<RosterStudent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(classroom.studentCount);
  const limit = 50;

  async function load(p: number) {
    setIsLoading(true);
    try {
      const res = await api.get(`/promotions/${promotionId}/roster/${classroom.section.id}`, { page: p, limit });
      const data = (res as any).data ?? {};
      setStudents((prev) => p === 1 ? data.students ?? [] : [...prev, ...(data.students ?? [])]);
      setTotal(data.total ?? classroom.studentCount);
      setPage(p);
    } finally {
      setIsLoading(false);
    }
  }

  function toggle() {
    if (!open && students.length === 0) load(1);
    setOpen((v) => !v);
  }

  const grade = classroom.section.grade;
  const label = grade ? `${grade.code ?? grade.name}${classroom.section.name}` : classroom.section.name;

  return (
    <div className="border-b border-zinc-100 last:border-0">
      <button
        onClick={toggle}
        className="w-full flex items-center gap-3 px-3 py-3 hover:bg-zinc-50 transition-colors text-left"
      >
        {open ? <ChevronDown size={13} className="text-zinc-400 shrink-0" /> : <ChevronRight size={13} className="text-zinc-400 shrink-0" />}
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FB]">
          <Layers size={12} className="text-[#406AAF]" />
        </div>
        <p className="body-font text-xs font-semibold text-[#1A1020] flex-1">{label}</p>
        <span className="body-font text-[10px] text-zinc-400 shrink-0">{total} students</span>
      </button>

      {open && (
        <div className="pb-1">
          {isLoading && students.length === 0 ? (
            <p className="body-font text-xs text-zinc-400 py-3 text-center">Loading…</p>
          ) : students.length === 0 ? (
            <p className="body-font text-xs text-zinc-400 py-3 text-center">No students</p>
          ) : (
            <>
              <div className="divide-y divide-zinc-50">
                {students.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 px-4 py-2">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-100 body-font text-[9px] font-semibold text-zinc-500">
                      {s.firstName[0]}{s.lastName[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="body-font text-xs text-[#1A1020]">{s.firstName} {s.lastName}</p>
                    </div>
                    <p className="body-font text-[10px] text-zinc-400 font-mono">{s.studentId}</p>
                  </div>
                ))}
              </div>
              {students.length < total && (
                <button
                  onClick={() => load(page + 1)}
                  disabled={isLoading}
                  className="w-full py-2 body-font text-xs text-[#406AAF] hover:bg-zinc-50 disabled:opacity-50"
                >
                  {isLoading ? "Loading…" : `Load more (${total - students.length} remaining)`}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function EditAcademicYearModal({
  promotion: initial,
  onClose,
  onUpdated,
}: {
  promotion: ApiPromotion;
  onClose: () => void;
  onUpdated: (p: ApiPromotion) => void;
}) {
  const [tab, setTab] = useState<"details" | "classrooms" | "students">("details");

  // ── Details tab ──
  const [name, setName] = useState(initial.name);
  const [entryYear, setEntryYear] = useState(initial.entryYear);
  const [description, setDescription] = useState(initial.description ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // ── Classrooms tab ──
  const [detail, setDetail] = useState<ApiPromotionDetail | null>(null);
  const [allGrades, setAllGrades] = useState<Grade[]>([]);
  const [allSectionsByGrade, setAllSectionsByGrade] = useState<Record<string, Section[]>>({});
  const [isLoadingClassrooms, setIsLoadingClassrooms] = useState(false);
  const [sectionOps, setSectionOps] = useState<Record<string, "adding" | "removing">>({});
  const [isAssigningAll, setIsAssigningAll] = useState(false);

  // ── Students tab ──
  const [rosterClassrooms, setRosterClassrooms] = useState<RosterClassroom[]>([]);
  const [totalRosterStudents, setTotalRosterStudents] = useState(initial._count.students);
  const [isLoadingRoster, setIsLoadingRoster] = useState(false);

  const loadDetail = useCallback(async () => {
    const res = await api.get<ApiPromotionDetail>(`/promotions/${initial.id}`);
    setDetail((res as any).data as ApiPromotionDetail);
  }, [initial.id]);

  const loadRoster = useCallback(async () => {
    setIsLoadingRoster(true);
    try {
      const res = await api.get(`/promotions/${initial.id}/roster`);
      const data = (res as any).data ?? {};
      setRosterClassrooms(data.classrooms ?? []);
      setTotalRosterStudents(data.totalStudents ?? 0);
    } finally {
      setIsLoadingRoster(false);
    }
  }, [initial.id]);

  useEffect(() => {
    if (tab !== "classrooms") return;
    let cancelled = false;
    setIsLoadingClassrooms(true);
    Promise.all([loadDetail(), getGrades().then((r) => r.items ?? [])])
      .then(async ([, grades]) => {
        if (cancelled) return;
        setAllGrades(grades);
        const groups: Record<string, Section[]> = {};
        await Promise.all(grades.map(async (g) => {
          const s = await getSections(g.id);
          if (!cancelled) groups[g.id] = s.items ?? [];
        }));
        if (!cancelled) setAllSectionsByGrade(groups);
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setIsLoadingClassrooms(false); });
    return () => { cancelled = true; };
  }, [tab, loadDetail]);

  useEffect(() => {
    if (tab !== "students") return;
    loadRoster();
  }, [tab, loadRoster]);

  async function saveDetails() {
    setIsSaving(true); setSaveError("");
    try {
      const res = await api.patch(`/promotions/${initial.id}`, {
        name: name.trim(), entryYear, description: description.trim() || undefined,
      });
      onUpdated((res as any).data as ApiPromotion);
    } catch (e: any) {
      setSaveError(e?.message ?? "Failed to save.");
    } finally {
      setIsSaving(false);
    }
  }

  async function assignSection(sectionId: string) {
    setSectionOps((p) => ({ ...p, [sectionId]: "adding" }));
    try {
      await api.put(`/sections/${sectionId}`, { promotionId: initial.id });
      await loadDetail();
    } finally {
      setSectionOps((p) => { const n = { ...p }; delete n[sectionId]; return n; });
    }
  }

  async function unassignSection(sectionId: string) {
    setSectionOps((p) => ({ ...p, [sectionId]: "removing" }));
    try {
      await api.put(`/sections/${sectionId}`, { promotionId: null });
      setDetail((prev) => prev ? { ...prev, sections: prev.sections.filter((s) => s.id !== sectionId) } : prev);
    } finally {
      setSectionOps((p) => { const n = { ...p }; delete n[sectionId]; return n; });
    }
  }

  async function assignAllUnassigned() {
    const unassignedIds = allGrades.flatMap((g) =>
      (allSectionsByGrade[g.id] ?? []).filter((s) => !assignedIds.has(s.id)).map((s) => s.id)
    );
    if (unassignedIds.length === 0) return;
    setIsAssigningAll(true);
    try {
      await Promise.all(unassignedIds.map((id) => api.put(`/sections/${id}`, { promotionId: initial.id })));
      await loadDetail();
    } finally {
      setIsAssigningAll(false);
    }
  }

  const assignedIds = new Set(detail?.sections.map((s) => s.id) ?? []);
  const unassignedCount = allGrades.reduce(
    (sum, g) => sum + (allSectionsByGrade[g.id] ?? []).filter((s) => !assignedIds.has(s.id)).length,
    0,
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#1A1020]/45 p-4 sm:p-6 overflow-y-auto" onClick={onClose}>
      <div className="mx-auto max-w-2xl rounded-2xl bg-white my-8" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-5 border-b border-zinc-100">
          <div>
            <h3 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">{initial.name}</h3>
            <p className="body-font text-xs text-zinc-400 mt-0.5">Entry {initial.entryYear} · Edit cohort details</p>
          </div>
          <button onClick={onClose} className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-400 hover:bg-zinc-50">
            <X size={13} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-zinc-100 px-5">
          {([
            { id: "details", label: "Details" },
            { id: "classrooms", label: `Classrooms (${detail?.sections.length ?? initial._count.sections})` },
            { id: "students", label: `Students (${totalRosterStudents})` },
          ] as const).map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`py-3 px-4 body-font text-xs font-semibold border-b-2 transition-colors ${
                tab === id ? "border-[#406AAF] text-[#406AAF]" : "border-transparent text-zinc-400 hover:text-zinc-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {/* ── Details ── */}
          {tab === "details" && (
            <div className="space-y-4">
              {saveError && <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 body-font text-xs text-rose-700">{saveError}</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="body-font text-xs text-zinc-500">Name *</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
                </div>
                <div>
                  <label className="body-font text-xs text-zinc-500">Entry Year *</label>
                  <input type="number" value={entryYear} onChange={(e) => setEntryYear(parseInt(e.target.value) || initial.entryYear)} min={2000} max={2100} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
                </div>
                <div>
                  <label className="body-font text-xs text-zinc-500">Status</label>
                  <div className="mt-2">
                    {initial.isActive
                      ? <span className="inline-flex items-center gap-1.5 body-font text-xs font-semibold text-emerald-700"><CheckCircle2 size={13} /> Active</span>
                      : <span className="body-font text-xs text-zinc-400">Inactive</span>}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="body-font text-xs text-zinc-500">Description</label>
                  <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional description" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
                </div>
              </div>
              <div className="flex items-center gap-2 border-t border-zinc-100 pt-4">
                <button onClick={saveDetails} disabled={isSaving || !name.trim()} className="rounded-xl bg-[#1A1020] px-4 py-2 body-font text-xs font-semibold text-white disabled:opacity-60">
                  {isSaving ? "Saving…" : "Save Changes"}
                </button>
                <button onClick={onClose} className="rounded-xl border border-zinc-200 px-4 py-2 body-font text-xs text-zinc-600 hover:bg-zinc-50">Cancel</button>
              </div>
            </div>
          )}

          {/* ── Classrooms ── */}
          {tab === "classrooms" && (
            <div className="space-y-5">
              {/* Assigned */}
              <div>
                <h4 className="body-font text-xs font-semibold text-zinc-600 mb-2">Assigned Classrooms</h4>
                {isLoadingClassrooms ? (
                  <p className="body-font text-xs text-zinc-400 py-4 text-center">Loading…</p>
                ) : !detail || detail.sections.length === 0 ? (
                  <p className="body-font text-xs text-zinc-400 py-4 text-center rounded-xl border border-dashed border-zinc-200">No classrooms assigned yet.</p>
                ) : (
                  <div className="rounded-xl border border-zinc-100 divide-y divide-zinc-50">
                    {detail.sections.map((sec) => (
                      <div key={sec.id} className="flex items-center gap-3 px-3 py-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FB]">
                          <Layers size={12} className="text-[#406AAF]" />
                        </div>
                        <p className="body-font text-xs font-semibold text-[#1A1020] flex-1">
                          {sec.grade.code ?? sec.grade.name}{sec.name}
                        </p>
                        <p className="body-font text-[10px] text-zinc-400 mr-2">{sec._count.students} students</p>
                        <button onClick={() => unassignSection(sec.id)} disabled={!!sectionOps[sec.id]} className="shrink-0 rounded-lg border border-zinc-200 px-2.5 py-1 body-font text-[11px] text-zinc-500 hover:border-rose-200 hover:text-rose-600 disabled:opacity-50 transition-colors">
                          {sectionOps[sec.id] === "removing" ? "…" : "Remove"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add classrooms */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="body-font text-xs font-semibold text-zinc-600">Add Classrooms</h4>
                  {unassignedCount > 0 && (
                    <button
                      onClick={assignAllUnassigned}
                      disabled={isAssigningAll || isLoadingClassrooms}
                      className="body-font text-[11px] font-semibold text-[#406AAF] hover:underline disabled:opacity-50"
                    >
                      {isAssigningAll ? "Assigning…" : `Assign All (${unassignedCount})`}
                    </button>
                  )}
                </div>
                {isLoadingClassrooms ? (
                  <p className="body-font text-xs text-zinc-400 py-4 text-center">Loading…</p>
                ) : unassignedCount === 0 ? (
                  <p className="body-font text-xs text-zinc-400 py-4 text-center rounded-xl border border-dashed border-zinc-200">All classrooms are assigned to this cohort.</p>
                ) : (
                  <div className="rounded-xl border border-zinc-100 divide-y divide-zinc-50 max-h-64 overflow-y-auto">
                    {allGrades.map((grade) => {
                      const unassigned = (allSectionsByGrade[grade.id] ?? []).filter((s) => !assignedIds.has(s.id));
                      if (unassigned.length === 0) return null;
                      return (
                        <div key={grade.id}>
                          <div className="px-3 py-2 bg-zinc-50">
                            <p className="body-font text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">{grade.code ?? grade.name}</p>
                          </div>
                          {unassigned.map((sec) => (
                            <div key={sec.id} className="flex items-center gap-3 px-3 py-2.5">
                              <p className="body-font text-xs text-zinc-700 flex-1">{(grade.code ?? grade.name)}{sec.name}</p>
                              {sec.studentCount != null && <p className="body-font text-[10px] text-zinc-400">{sec.studentCount} students</p>}
                              <button onClick={() => assignSection(sec.id)} disabled={!!sectionOps[sec.id]} className="shrink-0 rounded-lg bg-[#EEF4FB] px-2.5 py-1 body-font text-[11px] font-semibold text-[#406AAF] hover:bg-[#dde9f8] disabled:opacity-50 transition-colors">
                                {sectionOps[sec.id] === "adding" ? "…" : "Add"}
                              </button>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Students ── */}
          {tab === "students" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="body-font text-xs font-semibold text-zinc-600">Roster by Classroom</p>
                  <p className="body-font text-[10px] text-zinc-400 mt-0.5">Expand a classroom to browse its students.</p>
                </div>
                <span className="body-font text-xs text-zinc-400">{totalRosterStudents} students total</span>
              </div>

              {isLoadingRoster ? (
                <p className="body-font text-xs text-zinc-400 py-4 text-center">Loading…</p>
              ) : rosterClassrooms.length === 0 ? (
                <p className="body-font text-xs text-zinc-400 py-6 text-center rounded-xl border border-dashed border-zinc-200">
                  No classrooms in this cohort. Assign classrooms first.
                </p>
              ) : (
                <div className="rounded-xl border border-zinc-100 overflow-hidden">
                  {rosterClassrooms.map((cls) => (
                    <SectionRosterAccordion
                      key={cls.section.id}
                      promotionId={initial.id}
                      classroom={cls}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Create Academic Year Modal ───────────────────────────────────────────────

function CreateAcademicYearModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (p: ApiPromotion) => void;
}) {
  const [name, setName] = useState("");
  const [entryYear, setEntryYear] = useState(new Date().getFullYear());
  const [description, setDescription] = useState("");

  const [grades, setGrades] = useState<Grade[]>([]);
  const [sectionsByGrade, setSectionsByGrade] = useState<Record<string, Section[]>>({});
  const [selectedSectionIds, setSelectedSectionIds] = useState<Set<string>>(new Set());
  const [isLoadingSections, setIsLoadingSections] = useState(true);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getGrades()
      .then(async (res) => {
        const gs = res.items ?? [];
        if (!cancelled) setGrades(gs);
        const groups: Record<string, Section[]> = {};
        await Promise.all(
          gs.map(async (g) => {
            const s = await getSections(g.id);
            if (!cancelled) groups[g.id] = s.items ?? [];
          })
        );
        if (!cancelled) setSectionsByGrade(groups);
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setIsLoadingSections(false); });
    return () => { cancelled = true; };
  }, []);

  function toggleSection(id: string) {
    setSelectedSectionIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleGrade(gradeId: string) {
    const sections = sectionsByGrade[gradeId] ?? [];
    const allSelected = sections.every((s) => selectedSectionIds.has(s.id));
    setSelectedSectionIds((prev) => {
      const next = new Set(prev);
      sections.forEach((s) => (allSelected ? next.delete(s.id) : next.add(s.id)));
      return next;
    });
  }

  async function handleSubmit() {
    if (!name.trim()) { setError("Name is required."); return; }
    setError(""); setIsSaving(true);
    try {
      const res = await api.post<ApiPromotion>("/promotions", {
        name: name.trim(),
        entryYear,
        description: description.trim() || undefined,
      });
      const promotion = (res as any).data as ApiPromotion;

      if (selectedSectionIds.size > 0) {
        await Promise.all(
          Array.from(selectedSectionIds).map((sectionId) =>
            api.put(`/sections/${sectionId}`, { promotionId: promotion.id })
          )
        );
      }

      onCreated(promotion);
    } catch (err: any) {
      setError(err?.message ?? "Failed to create academic year.");
    } finally {
      setIsSaving(false);
    }
  }

  const totalSelected = selectedSectionIds.size;

  return (
    <div className="fixed inset-0 z-50 bg-[#1A1020]/45 p-4 sm:p-6 overflow-y-auto" onClick={onClose}>
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-5 my-8" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-zinc-200/80 pb-3">
          <div>
            <h3 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">New Academic Year</h3>
            <p className="body-font text-xs text-zinc-500 mt-0.5">Create a cohort and assign existing classrooms to it.</p>
          </div>
          <button onClick={onClose} className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-400 hover:bg-zinc-50">
            <X size={13} />
          </button>
        </div>

        {error && (
          <p className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 body-font text-xs text-rose-700">{error}</p>
        )}

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="body-font text-xs text-zinc-500">Name *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. 2025-2026"
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
              />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-500">Entry Year *</label>
              <input
                type="number"
                value={entryYear}
                onChange={(e) => setEntryYear(parseInt(e.target.value) || new Date().getFullYear())}
                min={2000} max={2100}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
              />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-500">Description (optional)</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Five-year secondary intake"
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="body-font text-xs font-semibold text-zinc-600">Assign Classrooms</label>
              <div className="flex items-center gap-2">
                {totalSelected > 0 && (
                  <span className="body-font text-xs text-[#406AAF] font-semibold">{totalSelected} selected</span>
                )}
                {grades.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const all = grades.flatMap((g) => sectionsByGrade[g.id] ?? []).map((s) => s.id);
                      const allSelected = all.every((id) => selectedSectionIds.has(id));
                      setSelectedSectionIds(allSelected ? new Set() : new Set(all));
                    }}
                    className="body-font text-[11px] font-semibold text-[#406AAF] hover:underline"
                  >
                    {grades.flatMap((g) => sectionsByGrade[g.id] ?? []).every((s) => selectedSectionIds.has(s.id))
                      ? "Deselect All"
                      : "Select All"}
                  </button>
                )}
              </div>
            </div>
            <p className="body-font text-xs text-zinc-400 mb-3">
              Select existing classrooms to link to this academic year.
            </p>

            {isLoadingSections ? (
              <p className="body-font text-xs text-zinc-400 py-4 text-center">Loading classrooms…</p>
            ) : grades.length === 0 ? (
              <p className="body-font text-xs text-zinc-400 py-4 text-center">No classrooms found.</p>
            ) : (
              <div className="rounded-xl border border-zinc-200 divide-y divide-zinc-100 max-h-72 overflow-y-auto">
                {grades.map((grade) => {
                  const sections = sectionsByGrade[grade.id] ?? [];
                  if (sections.length === 0) return null;
                  const allGradeSelected = sections.every((s) => selectedSectionIds.has(s.id));
                  return (
                    <div key={grade.id}>
                      <button
                        onClick={() => toggleGrade(grade.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 bg-zinc-50 hover:bg-zinc-100 transition-colors text-left"
                      >
                        <input
                          type="checkbox"
                          checked={allGradeSelected}
                          onChange={() => {}}
                          className="h-3.5 w-3.5 accent-[#406AAF] pointer-events-none"
                        />
                        <span className="body-font text-xs font-semibold text-[#1A1020]">
                          {grade.code ?? grade.name}
                        </span>
                        <span className="body-font text-[10px] text-zinc-400">
                          {sections.length} section{sections.length !== 1 ? "s" : ""}
                        </span>
                      </button>
                      <div className="divide-y divide-zinc-50">
                        {sections.map((section) => (
                          <button
                            key={section.id}
                            onClick={() => toggleSection(section.id)}
                            className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-zinc-50 transition-colors text-left"
                          >
                            <input
                              type="checkbox"
                              checked={selectedSectionIds.has(section.id)}
                              onChange={() => {}}
                              className="h-3.5 w-3.5 accent-[#406AAF] pointer-events-none"
                            />
                            <span className="body-font text-xs text-zinc-700">
                              {grade.code ?? grade.name}{section.name}
                            </span>
                            {section.studentCount != null && (
                              <span className="ml-auto body-font text-[10px] text-zinc-400">
                                {section.studentCount} students
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 border-t border-zinc-100 pt-4">
          <button
            onClick={handleSubmit}
            disabled={isSaving || !name.trim()}
            className="rounded-xl bg-[#1A1020] px-4 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
          >
            {isSaving ? "Creating…" : "Create Academic Year"}
          </button>
          <button onClick={onClose} className="rounded-xl border border-zinc-200 px-4 py-2 body-font text-xs text-zinc-600 hover:bg-zinc-50">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Academic Years Tab ───────────────────────────────────────────────────────

function AcademicYearsTab() {
  const [promotions, setPromotions] = useState<ApiPromotion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<ApiPromotion | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);

  useEffect(() => {
    api.get<ApiPromotion[]>("/promotions")
      .then((res) => setPromotions((res as any).data ?? []))
      .catch(() => setPromotions([]))
      .finally(() => setIsLoading(false));
  }, []);

  async function setActive(id: string) {
    setActivatingId(id);
    try {
      await api.patch(`/promotions/${id}`, { isActive: true });
      setPromotions((prev) => prev.map((p) => ({ ...p, isActive: p.id === id })));
    } finally {
      setActivatingId(null);
    }
  }

  function onCreated(p: ApiPromotion) {
    setPromotions((prev) => [p, ...prev]);
    setShowCreate(false);
  }

  function onUpdated(p: ApiPromotion) {
    setPromotions((prev) => prev.map((x) => (x.id === p.id ? { ...x, ...p } : x)));
    setEditingPromotion(null);
  }

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">Academic Years</h2>
          <p className="body-font text-xs text-zinc-500 mt-0.5">
            Each cohort links students and classrooms to a specific school year.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-80"
        >
          <Plus size={13} /> New Academic Year
        </button>
      </div>

      {isLoading ? (
        <p className="body-font text-xs text-zinc-400 py-8 text-center">Loading…</p>
      ) : promotions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center">
          <CalendarDays size={22} className="text-zinc-300 mx-auto mb-3" />
          <p className="body-font text-sm font-semibold text-zinc-600">No academic years yet</p>
          <p className="body-font text-xs text-zinc-400 mt-1">Create your first cohort to link students and classrooms.</p>
          <button
            onClick={() => setShowCreate(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white"
          >
            <Plus size={13} /> New Academic Year
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {promotions.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-4 rounded-xl border border-zinc-100 bg-white px-4 py-3 hover:border-zinc-200 transition-colors"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FB]">
                <BookOpen size={15} className="text-[#406AAF]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="body-font text-sm font-semibold text-[#1A1020]">{p.name}</p>
                  {p.isActive && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 body-font text-[10px] font-semibold text-emerald-700">
                      <CheckCircle2 size={9} /> Active
                    </span>
                  )}
                </div>
                <p className="body-font text-xs text-zinc-400 mt-0.5">
                  Entry {p.entryYear}{p.description ? ` · ${p.description}` : ""}
                </p>
              </div>
              <div className="hidden sm:flex items-center gap-4 shrink-0">
                <div className="text-center">
                  <p className="body-font text-xs font-semibold text-[#1A1020]">{p._count.sections}</p>
                  <p className="body-font text-[10px] text-zinc-400">Classrooms</p>
                </div>
                <div className="text-center">
                  <p className="body-font text-xs font-semibold text-[#1A1020]">{p._count.students}</p>
                  <p className="body-font text-[10px] text-zinc-400">Students</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!p.isActive && (
                  <button
                    onClick={() => setActive(p.id)}
                    disabled={activatingId === p.id}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
                  >
                    {activatingId === p.id ? "…" : "Set Active"}
                  </button>
                )}
                <button
                  onClick={() => setEditingPromotion(p)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                >
                  <Pencil size={11} /> Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateAcademicYearModal onClose={() => setShowCreate(false)} onCreated={onCreated} />
      )}
      {editingPromotion && (
        <EditAcademicYearModal
          promotion={editingPromotion}
          onClose={() => setEditingPromotion(null)}
          onUpdated={onUpdated}
        />
      )}
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CalendarSettingsSketch() {
  const milestoneCounter = useRef(200);
  const [activeTab, setActiveTab] = useState<"years" | "timeline">("years");

  const [timelines, setTimelines] = useState<AcademicTimeline[]>([]);
  const [timelinePromotions, setTimelinePromotions] = useState<ApiPromotion[]>([]);
  const [isLoadingTimeline, setIsLoadingTimeline] = useState(false);
  // selectedYear stores the promotion id; academicYear is derived as YYYY-YYYY
  const [selectedPromotionId, setSelectedPromotionId] = useState<string>("");
  const [selectedTerm, setSelectedTerm] = useState<string>("");
  const [isRulesDialogOpen, setIsRulesDialogOpen] = useState(false);
  const [selectedWindowId, setSelectedWindowId] = useState<string | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [milestonesByWindow, setMilestonesByWindow] = useState<Record<string, MilestoneItem[]>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState("");
  const [newMilestoneDue, setNewMilestoneDue] = useState("");
  const [newMilestoneAssignee, setNewMilestoneAssignee] = useState("");
  const [newMilestoneNotes, setNewMilestoneNotes] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createType, setCreateType] = useState("GRADE_SUBMISSION");
  const [createTerm, setCreateTerm] = useState("");
  const [createStart, setCreateStart] = useState("");
  const [createEnd, setCreateEnd] = useState("");
  const [createDesc, setCreateDesc] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const selectedPromotion = timelinePromotions.find((p) => p.id === selectedPromotionId) ?? null;
  // Always YYYY-YYYY derived from entryYear — satisfies backend @Matches(/^\d{4}-\d{4}$/)
  const selectedAcademicYear = selectedPromotion
    ? `${selectedPromotion.entryYear}-${selectedPromotion.entryYear + 1}`
    : "";

  useEffect(() => {
    if (activeTab !== "timeline") return;
    setIsLoadingTimeline(true);
    api.get<ApiPromotion[]>("/promotions")
      .then((res) => {
        const list: ApiPromotion[] = (res as any).data ?? [];
        setTimelinePromotions(list);
        if (list.length > 0 && !selectedPromotionId) {
          const active = list.find((p) => p.isActive) ?? list[0];
          setSelectedPromotionId(active.id);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoadingTimeline(false));
  }, [activeTab]);

  useEffect(() => {
    if (!selectedAcademicYear || activeTab !== "timeline") return;
    api.get<AcademicTimeline[]>("/academics/timelines", { academicYear: selectedAcademicYear, term: selectedTerm || undefined })
      .then((res) => {
        const items = Array.isArray((res as any).data) ? (res as any).data : [];
        setTimelines(items);
      })
      .catch(() => setTimelines([]));
  }, [selectedAcademicYear, selectedTerm, activeTab]);

  const termsForYear = [...new Set(timelines.map((t) => t.term).filter(Boolean) as string[])].sort();
  const laneGroups: Record<LaneStatus, AcademicTimeline[]> = {
    open: timelines.filter((t) => t.status === "DRAFT"),
    risk: [],
    locked: timelines.filter((t) => t.status === "ACTIVE"),
    done: timelines.filter((t) => t.status === "CLOSED" || t.status === "CANCELLED"),
  };
  const statusCounts = {
    locked: laneGroups.locked.length,
    dueSoon: timelines.filter((t) => {
      const diff = (new Date(t.endDate).getTime() - Date.now()) / 86400000;
      return diff >= 0 && diff <= 7;
    }).length,
    overdue: timelines.filter((t) => new Date(t.endDate) < new Date() && t.status === "ACTIVE").length,
  };

  const selectedWindow = timelines.find((c) => c.id === selectedWindowId) ?? null;
  const selectedWindowMilestones = selectedWindowId ? (milestonesByWindow[selectedWindowId] ?? []) : [];
  const detailOpen = selectedWindowId !== null;

  const openDetail = (id: string) => {
    setSelectedWindowId(id);
    setShowAddForm(false);
    resetAddForm();
    requestAnimationFrame(() => requestAnimationFrame(() => setDetailVisible(true)));
  };
  const closeDetail = () => {
    setDetailVisible(false);
    setTimeout(() => { setSelectedWindowId(null); setShowAddForm(false); }, 220);
  };
  const resetAddForm = () => {
    setNewMilestoneTitle(""); setNewMilestoneDue(""); setNewMilestoneAssignee(""); setNewMilestoneNotes("");
  };
  const addMilestone = () => {
    if (!selectedWindowId || !newMilestoneTitle.trim()) return;
    const next: MilestoneItem = {
      id: `MS-${++milestoneCounter.current}`,
      title: newMilestoneTitle.trim(),
      due: newMilestoneDue || "TBD",
      assignee: newMilestoneAssignee,
      status: "Not Started",
      notes: newMilestoneNotes.trim(),
    };
    setMilestonesByWindow((prev) => ({ ...prev, [selectedWindowId]: [...(prev[selectedWindowId] ?? []), next] }));
    resetAddForm();
    setShowAddForm(false);
  };
  const deleteMilestone = (milestoneId: string) => {
    if (!selectedWindowId) return;
    setMilestonesByWindow((prev) => ({
      ...prev,
      [selectedWindowId]: (prev[selectedWindowId] ?? []).filter((m) => m.id !== milestoneId),
    }));
  };

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Academic Calendar"
        subtitle="Manage academic years, cohort assignments, and term timeline windows."
        breadcrumbs={["Academics", "Calendar"]}
        actions={
          activeTab === "timeline" ? (
            <>
              <button onClick={() => setIsRulesDialogOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold body-font text-zinc-600">
                <Settings2 size={13} /> Timeline Rules
              </button>
              <AcademicsActionButton icon={Plus} tone="dark" onClick={() => setShowCreateForm(true)}>
                Add Timeline Window
              </AcademicsActionButton>
            </>
          ) : null
        }
      />

      {/* Page tabs */}
      <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
        {([
          { id: "years", label: "Academic Years", icon: BookOpen },
          { id: "timeline", label: "Timeline", icon: CalendarDays },
        ] as const).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 body-font text-sm font-semibold transition-colors ${
              activeTab === id ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50"
            }`}
          >
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      {/* ── Academic Years tab ── */}
      {activeTab === "years" && (
        <section className="rounded-2xl bg-white p-4 sm:p-5">
          <AcademicYearsTab />
        </section>
      )}

      {/* ── Timeline tab ── */}
      {activeTab === "timeline" && !detailOpen && (
        <>
          <section className="rounded-2xl bg-[#F8FAFD] p-4 sm:p-5">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedPromotionId}
                  onChange={(e) => { setSelectedPromotionId(e.target.value); setSelectedTerm(""); }}
                  disabled={isLoadingTimeline}
                  className="rounded-full border border-zinc-200 bg-white px-3 py-1 body-font text-xs font-semibold text-[#1A1020] outline-none focus:border-[#427AB5] disabled:opacity-60"
                >
                  {timelinePromotions.length === 0 && <option value="">No academic years — create one first</option>}
                  {timelinePromotions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.entryYear}-{p.entryYear + 1})
                    </option>
                  ))}
                </select>
                {termsForYear.length > 0 && (
                  <select
                    value={selectedTerm}
                    onChange={(e) => setSelectedTerm(e.target.value)}
                    className="rounded-full border border-zinc-200 bg-white px-3 py-1 body-font text-xs font-semibold text-[#1A1020] outline-none focus:border-[#427AB5]"
                  >
                    <option value="">All terms</option>
                    {termsForYear.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                )}
                <span className="rounded-full bg-white px-3 py-1 body-font text-xs text-zinc-500">
                  {timelines.length} window{timelines.length !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-zinc-200 px-2.5 py-1 body-font text-[11px] font-semibold text-zinc-700">Active: {statusCounts.locked}</span>
                <span className="rounded-full bg-amber-100 px-2.5 py-1 body-font text-[11px] font-semibold text-amber-700">Due soon: {statusCounts.dueSoon}</span>
                <span className="rounded-full bg-rose-100 px-2.5 py-1 body-font text-[11px] font-semibold text-rose-700">Overdue: {statusCounts.overdue}</span>
              </div>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
              <div>
                <h2 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">Term Timeline Board</h2>
                <p className="body-font mt-1 text-xs text-zinc-500">Academic windows grouped by status.</p>
              </div>
              <AcademicsStatusBadge tone="neutral">
                {isLoadingTimeline ? "Loading..." : `${timelines.length} windows`}
              </AcademicsStatusBadge>
            </div>

            {timelinePromotions.length === 0 ? (
              <div className="py-12 text-center">
                <p className="body-font text-sm text-zinc-400">No academic years yet.</p>
                <button
                  onClick={() => setActiveTab("years")}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white"
                >
                  <BookOpen size={13} /> Create Academic Year
                </button>
              </div>
            ) : isLoadingTimeline ? (
              <p className="py-8 text-center body-font text-sm text-zinc-400">Loading timelines…</p>
            ) : timelines.length === 0 ? (
              <div className="py-12 text-center">
                <p className="body-font text-sm text-zinc-400">No timeline windows for this year.</p>
                <button onClick={() => setShowCreateForm(true)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white">
                  <Plus size={13} /> Add first window
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto pb-1">
                <div className="grid min-w-180 grid-cols-3 gap-3">
                  {([
                    { id: "draft", title: "Draft", subtitle: "Planned windows", state: "open" as LaneStatus, items: laneGroups.open },
                    { id: "active", title: "Active", subtitle: "Open & enforceable", state: "locked" as LaneStatus, items: laneGroups.locked },
                    { id: "closed", title: "Closed / Cancelled", subtitle: "Completed windows", state: "done" as LaneStatus, items: laneGroups.done },
                  ] as const).map((lane) => (
                    <article key={lane.id} className="rounded-xl bg-[#F8FAFD] p-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div>
                          <h3 className="atlas-font text-sm font-black text-[#1A1020]">{lane.title}</h3>
                          <p className="body-font text-[11px] text-zinc-500">{lane.subtitle}</p>
                        </div>
                        <span className={`rounded-full px-2 py-1 body-font text-[10px] font-semibold ${laneTone(lane.state)}`}>{lane.items.length}</span>
                      </div>
                      <div className="space-y-2">
                        {lane.items.length === 0 && <p className="py-4 text-center body-font text-[11px] text-zinc-400">No windows</p>}
                        {lane.items.map((window) => {
                          const start = new Date(window.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
                          const end = new Date(window.endDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
                          const tone: "success" | "primary" | "neutral" | "warning" | "danger" =
                            window.status === "ACTIVE" ? "success" : window.status === "DRAFT" ? "primary" : window.status === "CANCELLED" ? "danger" : "neutral";
                          return (
                            <button key={window.id} onClick={() => openDetail(window.id)} className="w-full rounded-lg bg-white p-2.5 text-left transition-colors hover:bg-[#EEF4FB]">
                              <div className="flex items-start justify-between gap-2">
                                <p className="body-font text-xs font-semibold text-[#1A1020]">{window.name}</p>
                                <AcademicsStatusBadge tone={tone}>{window.status}</AcademicsStatusBadge>
                              </div>
                              <p className="body-font mt-1 text-[11px] text-zinc-500">{window.type}</p>
                              <p className="body-font mt-0.5 text-[11px] text-zinc-500">{start} – {end}</p>
                              {window.term && <p className="body-font text-[11px] text-zinc-400">{window.term}</p>}
                            </button>
                          );
                        })}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* ── Window detail ── */}
      {activeTab === "timeline" && detailOpen && selectedWindow && (
        <section className={`rounded-2xl bg-white p-5 sm:p-6 transition-all duration-200 ease-out ${detailVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"}`}>
          <div className="mb-6 border-b border-zinc-200/80 pb-5">
            <div className="mb-3">
              <button onClick={closeDetail} className="body-font text-xs font-semibold text-zinc-400 transition-colors hover:text-[#1A1020]">← Back to board</button>
            </div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">{selectedWindow.name}</h2>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  {new Date(selectedWindow.startDate).toLocaleDateString()} – {new Date(selectedWindow.endDate).toLocaleDateString()}
                  {selectedWindow.term ? ` · ${selectedWindow.term}` : ""}
                  {selectedWindow.description ? ` · ${selectedWindow.description}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {selectedWindow.status === "DRAFT" && (
                  <button
                    onClick={async () => {
                      await api.patch(`/academics/timelines/${selectedWindow.id}/activate`, {});
                      setTimelines((prev) => prev.map((t) => t.id === selectedWindow.id ? { ...t, status: "ACTIVE" as const } : t));
                    }}
                    className="rounded-md bg-emerald-600 px-2.5 py-1.5 body-font text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Activate
                  </button>
                )}
                {selectedWindow.status === "ACTIVE" && (
                  <button
                    onClick={async () => {
                      await api.patch(`/academics/timelines/${selectedWindow.id}/close`, {});
                      setTimelines((prev) => prev.map((t) => t.id === selectedWindow.id ? { ...t, status: "CLOSED" as const } : t));
                    }}
                    className="rounded-md bg-zinc-700 px-2.5 py-1.5 body-font text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    Close
                  </button>
                )}
                <AcademicsStatusBadge tone={selectedWindow.status === "ACTIVE" ? "success" : selectedWindow.status === "DRAFT" ? "primary" : selectedWindow.status === "CANCELLED" ? "danger" : "neutral"}>
                  {selectedWindow.status}
                </AcademicsStatusBadge>
                <button onClick={closeDetail} className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600" aria-label="Close">
                  <X size={13} />
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_272px]">
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="atlas-font text-sm font-black text-[#1A1020]">Milestones</h3>
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 body-font text-[11px] text-zinc-500">{selectedWindowMilestones.length}</span>
                </div>
                {!showAddForm && (
                  <button onClick={() => setShowAddForm(true)} className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1.5 body-font text-xs text-zinc-600 transition-colors hover:bg-zinc-50">
                    <Plus size={11} /> New milestone
                  </button>
                )}
              </div>
              <div className="overflow-hidden rounded-xl border border-zinc-100">
                {selectedWindowMilestones.length === 0 && !showAddForm ? (
                  <p className="bg-white px-4 py-10 text-center body-font text-xs text-zinc-400">No milestones yet.</p>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {selectedWindowMilestones.map((ms) => (
                      <div key={ms.id} className="group flex items-center gap-3 bg-white px-4 py-3 transition-colors hover:bg-zinc-50">
                        <MilestoneStatusDot status={ms.status} />
                        <div className="min-w-0 flex-1">
                          <p className="body-font truncate text-sm text-[#1A1020]">{ms.title}</p>
                          {ms.notes && <p className="body-font mt-0.5 truncate text-[11px] text-zinc-400">{ms.notes}</p>}
                        </div>
                        {ms.due !== "TBD" && <span className="shrink-0 rounded-md bg-zinc-100 px-2 py-0.5 body-font text-[11px] text-zinc-500">{ms.due}</span>}
                        <AssigneeChip name={ms.assignee} />
                        <button onClick={() => deleteMilestone(ms.id)} className="ml-0.5 shrink-0 text-zinc-300 opacity-0 transition-opacity hover:text-zinc-500 group-hover:opacity-100"><X size={12} /></button>
                      </div>
                    ))}
                  </div>
                )}
                {showAddForm ? (
                  <div className="space-y-2.5 border-t border-zinc-100 bg-white p-4">
                    <input autoFocus value={newMilestoneTitle} onChange={(e) => setNewMilestoneTitle(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addMilestone(); if (e.key === "Escape") { setShowAddForm(false); resetAddForm(); } }} placeholder="Milestone title" className="w-full body-font text-sm text-[#1A1020] outline-none placeholder:text-zinc-400" />
                    <div className="flex flex-wrap items-center gap-2">
                      <input value={newMilestoneDue} onChange={(e) => setNewMilestoneDue(e.target.value)} placeholder="Due date (e.g. Jun 20, 2026)" className="w-52 rounded-md border border-zinc-200 px-2.5 py-1.5 body-font text-xs text-zinc-600 outline-none focus:border-[#427AB5]" />
                    </div>
                    <textarea value={newMilestoneNotes} onChange={(e) => setNewMilestoneNotes(e.target.value)} placeholder="Notes (optional)" rows={2} className="w-full resize-none rounded-md border border-zinc-200 px-2.5 py-1.5 body-font text-xs text-zinc-600 outline-none focus:border-[#427AB5]" />
                    <div className="flex items-center gap-2">
                      <button onClick={addMilestone} className="rounded-md bg-[#1A1020] px-3 py-1.5 body-font text-xs font-semibold text-white">Save</button>
                      <button onClick={() => { setShowAddForm(false); resetAddForm(); }} className="rounded-md border border-zinc-200 px-3 py-1.5 body-font text-xs text-zinc-600">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setShowAddForm(true)} className="flex w-full items-center gap-2 border-t border-zinc-100 bg-white px-4 py-3 body-font text-xs text-zinc-400 transition-colors hover:bg-zinc-50 hover:text-zinc-600">
                    <Plus size={12} /> Add a milestone...
                  </button>
                )}
              </div>
            </div>
            <div className="space-y-4">
              <div className="rounded-xl border border-zinc-100 bg-[#F8FAFD] p-4">
                <p className="atlas-font mb-3 text-[10px] font-black uppercase tracking-wider text-zinc-400">Details</p>
                <div className="space-y-3 body-font text-xs">
                  <div><p className="text-zinc-400">Type</p><p className="mt-0.5 font-medium text-[#1A1020]">{selectedWindow.type}</p></div>
                  <div><p className="text-zinc-400">Academic Year</p><p className="mt-0.5 font-medium text-[#1A1020]">{selectedWindow.academicYear}</p></div>
                  <div><p className="text-zinc-400">Term</p><p className="mt-0.5 font-medium text-[#1A1020]">{selectedWindow.term || "—"}</p></div>
                  <div><p className="text-zinc-400">Window</p><p className="mt-0.5 font-medium text-[#1A1020]">{new Date(selectedWindow.startDate).toLocaleDateString()} – {new Date(selectedWindow.endDate).toLocaleDateString()}</p></div>
                  <div><p className="text-zinc-400">Status</p><div className="mt-1"><AcademicsStatusBadge tone={selectedWindow.status === "ACTIVE" ? "success" : selectedWindow.status === "DRAFT" ? "primary" : "neutral"}>{selectedWindow.status}</AcademicsStatusBadge></div></div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Create timeline window dialog */}
      {showCreateForm && (
        <div className="fixed inset-0 z-50 bg-[#1A1020]/45 p-4 sm:p-6" onClick={() => setShowCreateForm(false)}>
          <div className="mx-auto max-w-xl rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-start justify-between gap-3 border-b border-zinc-200/80 pb-3">
              <h3 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">New Timeline Window</h3>
              <button onClick={() => setShowCreateForm(false)} className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-400 hover:bg-zinc-50"><X size={13} /></button>
            </div>
            {saveError && <p className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 body-font text-xs text-rose-700">{saveError}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="body-font text-xs text-zinc-500">Name</label>
                <input value={createName} onChange={(e) => setCreateName(e.target.value)} placeholder="e.g. Term 1 Grade Submission" className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">Type</label>
                <select value={createType} onChange={(e) => setCreateType(e.target.value)} className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]">
                  {["GRADE_SUBMISSION", "EXAM_SCHEDULING", "TIMETABLE_EDITING", "REPORT_PUBLISHING", "ENROLLMENT", "GENERAL"].map((t) => (
                    <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">Academic Year</label>
                <select
                  value={selectedPromotionId}
                  onChange={(e) => setSelectedPromotionId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
                >
                  <option value="">Select year</option>
                  {timelinePromotions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.entryYear}-{p.entryYear + 1})
                    </option>
                  ))}
                </select>
                {selectedAcademicYear && (
                  <p className="mt-1 body-font text-[10px] text-zinc-400">Will be saved as: {selectedAcademicYear}</p>
                )}
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">Term (optional)</label>
                <input value={createTerm} onChange={(e) => setCreateTerm(e.target.value)} placeholder="e.g. T1" className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">Start Date</label>
                <input type="date" value={createStart} onChange={(e) => setCreateStart(e.target.value)} className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">End Date</label>
                <input type="date" value={createEnd} onChange={(e) => setCreateEnd(e.target.value)} className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
              </div>
              <div className="sm:col-span-2">
                <label className="body-font text-xs text-zinc-500">Description (optional)</label>
                <textarea value={createDesc} onChange={(e) => setCreateDesc(e.target.value)} rows={2} className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm resize-none outline-none focus:border-[#406AAF]" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button
                disabled={isSaving}
                onClick={async () => {
                  if (!createName.trim() || !selectedAcademicYear || !createStart || !createEnd) {
                    setSaveError("Name, academic year, start and end dates are required.");
                    return;
                  }
                  setSaveError(""); setIsSaving(true);
                  try {
                    const res = await api.post<AcademicTimeline>("/academics/timelines", {
                      name: createName.trim(),
                      type: createType,
                      academicYear: selectedAcademicYear,
                      term: createTerm || undefined,
                      startDate: new Date(createStart).toISOString(),
                      endDate: new Date(createEnd).toISOString(),
                      description: createDesc || undefined,
                    });
                    setTimelines((prev) => [...prev, (res as any).data]);
                    setShowCreateForm(false);
                    setCreateName(""); setCreateTerm(""); setCreateStart(""); setCreateEnd(""); setCreateDesc("");
                  } catch (err: any) {
                    setSaveError(err?.message ?? "Failed to create window.");
                  } finally {
                    setIsSaving(false);
                  }
                }}
                className="rounded-md bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
              >
                {isSaving ? "Creating…" : "Create Window"}
              </button>
              <button onClick={() => setShowCreateForm(false)} className="rounded-md border border-zinc-200 px-3 py-2 body-font text-xs text-zinc-600 hover:bg-zinc-50">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Timeline Rules dialog */}
      {isRulesDialogOpen && (
        <div className="fixed inset-0 z-50 bg-[#1A1020]/45 p-4 sm:p-6" onClick={() => setIsRulesDialogOpen(false)}>
          <div className="mx-auto max-w-3xl rounded-2xl bg-white p-4 sm:p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-start justify-between gap-3 border-b border-zinc-200/80 pb-3">
              <div>
                <h3 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">Timeline Rules & Lock Controls</h3>
                <p className="mt-1 body-font text-xs text-zinc-500">Manage calendar locks and rule policies for term timeline governance.</p>
              </div>
              <button onClick={() => setIsRulesDialogOpen(false)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50"><X size={14} /></button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <section className="rounded-xl bg-[#F8FAFD] p-3.5">
                <h4 className="atlas-font text-sm font-black text-[#1A1020]">Lock Controls</h4>
                <div className="mt-3 space-y-2 body-font text-xs text-zinc-600">
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2"><span>Planning edits</span><span className="inline-flex items-center gap-1 text-emerald-700"><Unlock size={12} /> Open</span></div>
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2"><span>Milestone dates</span><span className="inline-flex items-center gap-1 text-zinc-700"><Lock size={12} /> Locked</span></div>
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2"><span>Published windows</span><span className="inline-flex items-center gap-1 text-zinc-700"><Lock size={12} /> Locked</span></div>
                </div>
              </section>
              <section className="rounded-xl bg-[#F8FAFD] p-3.5">
                <h4 className="atlas-font text-sm font-black text-[#1A1020]">Timeline Rules</h4>
                <div className="mt-3 space-y-2 body-font text-xs text-zinc-600">
                  <div className="rounded-lg bg-white px-3 py-2">Freeze timeline 10 days before report release.</div>
                  <div className="rounded-lg bg-white px-3 py-2">Require HoD approval for CAT or moderation date shifts.</div>
                  <div className="rounded-lg bg-white px-3 py-2">Auto-flag windows with no owner after publish.</div>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
