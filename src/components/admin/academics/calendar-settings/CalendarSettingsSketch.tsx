"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Pencil,
  Plus,
  X,
  BookOpen,
  Layers,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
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

// ─── Inline Academic Year Editor ──────────────────────────────────────────────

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

function AcademicYearInlineEditor({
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
    <div className="overflow-hidden rounded-2xl border border-[#C9D9EB] bg-[#F8FAFD] shadow-sm">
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
          {""}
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
            <div key={p.id} className="space-y-2">
              <div
                className={`flex items-center gap-4 rounded-xl border bg-white px-4 py-3 transition-colors ${
                  editingPromotion?.id === p.id
                    ? "border-[#AFC7E1]"
                    : "border-zinc-100 hover:border-zinc-200"
                }`}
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
                    onClick={() =>
                      setEditingPromotion((current) => (current?.id === p.id ? null : p))
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                  >
                    <Pencil size={11} /> {editingPromotion?.id === p.id ? "Close" : "Edit"}
                  </button>
                </div>
              </div>

              {editingPromotion?.id === p.id && (
                <AcademicYearInlineEditor
                  promotion={p}
                  onClose={() => setEditingPromotion(null)}
                  onUpdated={onUpdated}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateAcademicYearModal onClose={() => setShowCreate(false)} onCreated={onCreated} />
      )}
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CalendarSettingsSketch() {
  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Academic Years"
        subtitle="Manage academic years and cohort assignments."
        breadcrumbs={["Academics", "Academic Years"]}
      />

      <section className="rounded-2xl bg-white p-4 sm:p-5">
        <AcademicYearsTab />
      </section>
    </div>
  );
}
