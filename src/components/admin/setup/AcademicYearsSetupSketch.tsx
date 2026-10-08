"use client";

import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Lock,
  Pencil,
  Plus,
  Trash2,
  X,
  BookOpen,
  Layers,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import { api } from "@/lib/api";
import { getGrades, getSections, type Grade, type Section } from "@/lib/classrooms";
import {
  academicYearString,
  activateTerm,
  closeTerm,
  createTerm,
  deleteTerm,
  listTerms,
  type AcademicTimeline,
} from "@/lib/academic-timelines";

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

type RosterStudentsResponse = {
  students: RosterStudent[];
  total: number;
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
      const res = await api.get<RosterStudentsResponse>(
        `/promotions/${promotionId}/roster/${classroom.section.id}`,
        { page: p, limit },
      );
      const data = res.data;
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
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<
    "details" | "classrooms" | "students" | "terms"
  >("details");

  // ── Details tab ──
  const [name, setName] = useState(initial.name);
  const [entryYear, setEntryYear] = useState(initial.entryYear);
  const [description, setDescription] = useState(initial.description ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // ── Terms tab ──
  const academicYear = academicYearString(initial);
  const [terms, setTerms] = useState<AcademicTimeline[]>([]);
  const [isLoadingTerms, setIsLoadingTerms] = useState(false);
  const [termName, setTermName] = useState("");
  const [termCode, setTermCode] = useState("T1");
  const [termStart, setTermStart] = useState("");
  const [termEnd, setTermEnd] = useState("");
  const [termBusy, setTermBusy] = useState(false);
  const [termError, setTermError] = useState("");
  const [termOps, setTermOps] = useState<Record<string, boolean>>({});

  const loadTerms = useCallback(async () => {
    setIsLoadingTerms(true);
    try {
      setTerms(await listTerms(academicYear));
    } catch {
      setTerms([]);
    } finally {
      setIsLoadingTerms(false);
    }
  }, [academicYear]);

  useEffect(() => {
    if (tab === "terms") loadTerms();
  }, [tab, loadTerms]);

  async function addTerm() {
    if (!termName.trim() || !termStart || !termEnd) {
      setTermError("Name, start and end dates are required.");
      return;
    }
    if (termEnd <= termStart) {
      setTermError("End date must be after the start date.");
      return;
    }
    setTermBusy(true);
    setTermError("");
    try {
      await createTerm({
        name: termName.trim(),
        academicYear,
        term: termCode.trim() || undefined,
        startDate: new Date(termStart).toISOString(),
        endDate: new Date(termEnd).toISOString(),
      });
      setTermName("");
      setTermStart("");
      setTermEnd("");
      await loadTerms();
    } catch (e: any) {
      setTermError(e?.message ?? "Failed to create term.");
    } finally {
      setTermBusy(false);
    }
  }

  async function runTermOp(id: string, op: () => Promise<unknown>) {
    setTermOps((p) => ({ ...p, [id]: true }));
    setTermError("");
    try {
      await op();
      await loadTerms();
      // Terms scope timetables, assessments and dashboards — refresh the whole
      // app so every view reflects the change.
      void queryClient.invalidateQueries();
    } catch (e: any) {
      setTermError(e?.message ?? "Action failed.");
    } finally {
      setTermOps((p) => {
        const n = { ...p };
        delete n[id];
        return n;
      });
    }
  }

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
      onUpdated((res).data as ApiPromotion);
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
            { id: "terms", label: `Terms${terms.length ? ` (${terms.length})` : ""}` },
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
                  <p className="body-font mt-1 text-[11px] text-zinc-400">Academic year <span className="font-semibold text-zinc-600">{academicYearString({ name, entryYear }).replace("-", "–")}</span></p>
                </div>
                <div>
                  <label className="body-font text-xs text-zinc-500">Start year *</label>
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

          {/* ── Terms ── */}
          {tab === "terms" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="body-font text-xs font-semibold text-zinc-600">
                    Terms for {academicYear}
                  </p>
                  <p className="body-font text-[10px] text-zinc-400 mt-0.5">
                    Terms are recorded against the academic year they belong to.
                  </p>
                </div>
              </div>

              {termError && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 body-font text-xs text-rose-700">
                  {termError}
                </p>
              )}

              {isLoadingTerms ? (
                <p className="body-font text-xs text-zinc-400 py-4 text-center">
                  Loading…
                </p>
              ) : terms.length === 0 ? (
                <p className="body-font text-xs text-zinc-400 py-4 text-center rounded-xl border border-dashed border-zinc-200">
                  No terms created for this academic year yet.
                </p>
              ) : (
                <div className="rounded-xl border border-zinc-100 divide-y divide-zinc-50">
                  {terms.map((t) => {
                    const busy = !!termOps[t.id];
                    return (
                      <div
                        key={t.id}
                        className="flex items-center gap-3 px-3 py-2.5"
                      >
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FB]">
                          <CalendarDays size={12} className="text-[#406AAF]" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="body-font text-xs font-semibold text-[#1A1020]">
                            {t.name}
                            {t.term ? (
                              <span className="ml-1.5 text-[10px] font-medium text-zinc-400">
                                {t.term}
                              </span>
                            ) : null}
                          </p>
                          <p className="body-font text-[10px] text-zinc-400">
                            {new Date(t.startDate).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}{" "}
                            –{" "}
                            {new Date(t.endDate).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 body-font text-[10px] font-semibold ${
                            t.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700"
                              : t.status === "CLOSED"
                                ? "bg-zinc-100 text-zinc-500"
                                : t.status === "CANCELLED"
                                  ? "bg-rose-50 text-rose-600"
                                  : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {t.status}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {t.status === "DRAFT" && (
                            <button
                              onClick={() =>
                                runTermOp(t.id, () => activateTerm(t.id))
                              }
                              disabled={busy}
                              className="rounded-lg border border-zinc-200 px-2.5 py-1 body-font text-[11px] font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
                            >
                              {busy ? "…" : "Activate"}
                            </button>
                          )}
                          {t.status === "ACTIVE" && (
                            <button
                              onClick={() =>
                                runTermOp(t.id, () => closeTerm(t.id))
                              }
                              disabled={busy}
                              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 body-font text-[11px] font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
                            >
                              <Lock size={10} /> {busy ? "…" : "Close"}
                            </button>
                          )}
                          {(t.status === "DRAFT" ||
                            t.status === "CANCELLED") && (
                            <button
                              onClick={() =>
                                runTermOp(t.id, () => deleteTerm(t.id))
                              }
                              disabled={busy}
                              className="rounded-lg border border-zinc-200 px-2 py-1 body-font text-[11px] text-zinc-500 hover:border-rose-200 hover:text-rose-600 disabled:opacity-50"
                            >
                              <Trash2 size={11} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Add term */}
              <div className="rounded-xl border border-zinc-100 p-3">
                <p className="body-font text-xs font-semibold text-zinc-600 mb-2">
                  Add a term
                </p>
                {!initial.isActive ? (
                  <p className="body-font text-xs text-zinc-400">
                    Open this academic year to add terms.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <div className="grid gap-2 sm:grid-cols-[1fr_100px]">
                      <input
                        value={termName}
                        onChange={(e) => setTermName(e.target.value)}
                        placeholder="Term name (e.g. Term 1)"
                        className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
                      />
                      <input
                        value={termCode}
                        onChange={(e) => setTermCode(e.target.value)}
                        placeholder="Code"
                        className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className="body-font text-[10px] text-zinc-400">
                        Start date
                        <input
                          type="date"
                          value={termStart}
                          onChange={(e) => setTermStart(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-[#1A1020] outline-none focus:border-[#406AAF]"
                        />
                      </label>
                      <label className="body-font text-[10px] text-zinc-400">
                        End date
                        <input
                          type="date"
                          value={termEnd}
                          onChange={(e) => setTermEnd(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-[#1A1020] outline-none focus:border-[#406AAF]"
                        />
                      </label>
                    </div>
                    <button
                      onClick={addTerm}
                      disabled={termBusy}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-4 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
                    >
                      <Plus size={13} /> {termBusy ? "Adding…" : "Add Term"}
                    </button>
                  </div>
                )}
              </div>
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
  const thisYear = new Date().getFullYear();
  const [entryYear, setEntryYear] = useState(thisYear);
  // Name defaults to the "YYYY-YYYY" range and follows the start year until
  // the admin types their own label.
  const [name, setName] = useState(`${thisYear}-${thisYear + 1}`);
  const [nameTouched, setNameTouched] = useState(false);
  const [description, setDescription] = useState("");

  function setStartYear(y: number) {
    setEntryYear(y);
    if (!nameTouched) setName(`${y}-${y + 1}`);
  }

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
      const promotion = (res).data as ApiPromotion;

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
            <div>
              <label className="body-font text-xs text-zinc-500">Start year *</label>
              <input
                type="number"
                value={entryYear}
                onChange={(e) => setStartYear(parseInt(e.target.value) || thisYear)}
                min={2000} max={2100}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
              />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-500">Ends</label>
              <input
                value={entryYear + 1}
                readOnly
                tabIndex={-1}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-sm text-zinc-500 outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="body-font text-xs text-zinc-500">Name *</label>
              <input
                value={name}
                onChange={(e) => { setNameTouched(true); setName(e.target.value); }}
                placeholder="e.g. 2026-2027"
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
              />
              <p className="body-font mt-1 text-[11px] text-zinc-400">
                Academic year{" "}
                <span className="font-semibold text-zinc-600">
                  {academicYearString({ name, entryYear }).replace("-", "–")}
                </span>{" "}
                — terms &amp; timetables are scoped to this.
              </p>
            </div>
            <div className="sm:col-span-2">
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
  const queryClient = useQueryClient();
  const [promotions, setPromotions] = useState<ApiPromotion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<ApiPromotion | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<{ id: string; message: string } | null>(
    null,
  );
  const [confirmDelete, setConfirmDelete] = useState<ApiPromotion | null>(null);

  // Quick-view of a year's terms right on the list row — separate from
  // editingPromotion (the full edit drawer), so viewing dates doesn't
  // require opening an editor. Fetched lazily, once per promotion, cached
  // by id so re-toggling doesn't re-fetch.
  const [termsOpenFor, setTermsOpenFor] = useState<string | null>(null);
  const [termsByPromotion, setTermsByPromotion] = useState<
    Record<string, AcademicTimeline[]>
  >({});
  const [termsLoading, setTermsLoading] = useState<string | null>(null);
  const [termsError, setTermsError] = useState<string | null>(null);

  useEffect(() => {
    api.get<ApiPromotion[]>("/promotions")
      .then((res) => setPromotions((res).data ?? []))
      .catch(() => setPromotions([]))
      .finally(() => setIsLoading(false));
  }, []);

  async function toggleTerms(p: ApiPromotion) {
    if (termsOpenFor === p.id) {
      setTermsOpenFor(null);
      return;
    }
    setTermsOpenFor(p.id);
    if (termsByPromotion[p.id]) return; // already cached
    setTermsLoading(p.id);
    setTermsError(null);
    try {
      const rows = await listTerms(academicYearString(p));
      setTermsByPromotion((prev) => ({ ...prev, [p.id]: rows }));
    } catch (e: any) {
      setTermsError(e?.message ?? "Could not load terms.");
    } finally {
      setTermsLoading(null);
    }
  }

  async function setOpen(id: string, open: boolean) {
    setBusyId(id);
    setRowError(null);
    try {
      await api.patch(`/promotions/${id}`, { isActive: open });
      setPromotions((prev) =>
        prev.map((p) =>
          open
            ? { ...p, isActive: p.id === id }
            : p.id === id
              ? { ...p, isActive: false }
              : p,
        ),
      );
    } catch (e: any) {
      setRowError({ id, message: e?.message ?? "Action failed." });
    } finally {
      setBusyId(null);
    }
  }

  async function deletePromotion(id: string) {
    setBusyId(id);
    setRowError(null);
    try {
      await api.delete(`/promotions/${id}`);
      setPromotions((prev) => prev.filter((p) => p.id !== id));
      setConfirmDelete(null);
      // Academic years scope classrooms, rosters, terms and dashboards — refresh
      // the whole app so every view reflects the removal.
      void queryClient.invalidateQueries();
    } catch (e: any) {
      setRowError({ id, message: e?.message ?? "Could not delete academic year." });
      setConfirmDelete(null);
    } finally {
      setBusyId(null);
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
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#427AB5] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-80"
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
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#427AB5] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-80"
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
                    {p.isActive ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 body-font text-[10px] font-semibold text-emerald-700">
                        <CheckCircle2 size={9} /> Open
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 body-font text-[10px] font-semibold text-zinc-500">
                        Closed
                      </span>
                    )}
                  </div>
                  <p className="body-font text-xs text-zinc-400 mt-0.5">
                    Entry {p.entryYear}{p.description ? ` · ${p.description}` : ""}
                  </p>
                  {rowError?.id === p.id && (
                    <p className="body-font text-[11px] text-rose-600 mt-1">
                      {rowError.message}
                    </p>
                  )}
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
                  {p.isActive ? (
                    <button
                      onClick={() => setOpen(p.id, false)}
                      disabled={busyId === p.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
                    >
                      <Lock size={11} /> {busyId === p.id ? "…" : "Close"}
                    </button>
                  ) : (
                    <button
                      onClick={() => setOpen(p.id, true)}
                      disabled={busyId === p.id}
                      className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
                    >
                      {busyId === p.id ? "…" : "Open"}
                    </button>
                  )}
                  <button
                    onClick={() => toggleTerms(p)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                    aria-expanded={termsOpenFor === p.id}
                  >
                    <CalendarDays size={11} />
                    Terms
                    {termsOpenFor === p.id ? (
                      <ChevronDown size={11} />
                    ) : (
                      <ChevronRight size={11} />
                    )}
                  </button>
                  <button
                    onClick={() =>
                      setEditingPromotion((current) => (current?.id === p.id ? null : p))
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                  >
                    <Pencil size={11} /> {editingPromotion?.id === p.id ? "Close" : "Edit"}
                  </button>
                  <button
                    onClick={() => {
                      setRowError(null);
                      setConfirmDelete(p);
                    }}
                    disabled={busyId === p.id}
                    className="inline-flex items-center justify-center rounded-lg border border-zinc-200 px-2 py-1.5 body-font text-xs text-zinc-500 hover:border-rose-200 hover:text-rose-600 disabled:opacity-50"
                    aria-label={`Delete ${p.name}`}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              {termsOpenFor === p.id && (
                <div className="rounded-xl border border-zinc-100 bg-zinc-50/60 px-3 py-2">
                  {termsLoading === p.id ? (
                    <p className="body-font px-1 py-2 text-xs text-zinc-400">
                      Loading terms…
                    </p>
                  ) : termsError ? (
                    <p className="body-font px-1 py-2 text-xs text-rose-600">
                      {termsError}
                    </p>
                  ) : (termsByPromotion[p.id] ?? []).length === 0 ? (
                    <p className="body-font px-1 py-2 text-xs text-zinc-400">
                      No terms set up for {academicYearString(p)} yet — use Edit
                      to add one.
                    </p>
                  ) : (
                    <div className="divide-y divide-zinc-100">
                      {(termsByPromotion[p.id] ?? []).map((t) => (
                        <div key={t.id} className="flex items-center gap-3 px-1 py-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white">
                            <CalendarDays size={12} className="text-[#406AAF]" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="body-font text-xs font-semibold text-[#1A1020]">
                              {t.name}
                              {t.term ? (
                                <span className="ml-1.5 text-[10px] font-medium text-zinc-400">
                                  {t.term}
                                </span>
                              ) : null}
                            </p>
                            <p className="body-font text-[10px] text-zinc-400">
                              {new Date(t.startDate).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}{" "}
                              –{" "}
                              {new Date(t.endDate).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 body-font text-[10px] font-semibold ${
                              t.status === "ACTIVE"
                                ? "bg-emerald-50 text-emerald-700"
                                : t.status === "CLOSED"
                                  ? "bg-zinc-100 text-zinc-500"
                                  : t.status === "CANCELLED"
                                    ? "bg-rose-50 text-rose-600"
                                    : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {t.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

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

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-xs rounded-2xl bg-white p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="atlas-font text-lg font-black text-[#1A1020]">
              Delete academic year?
            </h3>
            <p className="body-font text-sm text-zinc-500">
              This permanently removes{" "}
              <span className="font-semibold text-[#1A1020]">
                {confirmDelete.name}
              </span>
              . Only years with no terms and no classrooms/students can be
              deleted.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setConfirmDelete(null)}
                className="flex-1 rounded-xl border border-zinc-200 py-2 body-font text-sm text-zinc-500 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                onClick={() => deletePromotion(confirmDelete.id)}
                disabled={busyId === confirmDelete.id}
                className="flex-1 rounded-xl bg-rose-500 py-2 body-font text-sm text-white hover:bg-rose-600 disabled:opacity-60"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CalendarSettingsSketch() {
  return (
    <div className="space-y-5 p-4 sm:p-5 lg:p-8">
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
