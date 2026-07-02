"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Filter,
  Save,
  School2,
  Star,
  UserRound,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";
import TeacherTimetableBuilder from "@/components/admin/teachers/TeacherTimetableBuilder";
import { api } from "@/lib/api";
import { getGrades, getSections, type Grade, type Section } from "@/lib/classrooms";

// ─── Types ────────────────────────────────────────────────────────────────────

type ApiTeacher = {
  id: string;
  teacherId?: string;
  firstName: string;
  lastName: string;
  department?: string | null;
  specialization?: string | null;
  email?: string | null;
  user?: { email?: string | null } | null;
};

type ApiSubject = { id: string; name: string; code: string; gradeId: string };

type Alignment = {
  sectionIds: string[];
  subjectIds: string[];
};

const PAGE_SIZE = 8;

export default function TeacherAssignmentsSketch() {
  const [teachers, setTeachers] = useState<ApiTeacher[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<ApiSubject[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Directory filters
  const [query, setQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("All Departments");
  const [page, setPage] = useState(1);
  const [showUnalignedOnly, setShowUnalignedOnly] = useState(false);

  // Detail
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailTab, setDetailTab] = useState<"assignments" | "timetable">("assignments");
  const [assignGradeFilter, setAssignGradeFilter] = useState<string>(""); // "" = all grades
  const [alignment, setAlignment] = useState<Alignment>({ sectionIds: [], subjectIds: [] });
  const [primarySectionIds, setPrimarySectionIds] = useState<string[]>([]);
  const [alignmentLoading, setAlignmentLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  // Aggregate alignment counts for the directory (sectionIds per teacher)
  const [alignmentCounts, setAlignmentCounts] = useState<
    Record<string, { sections: number; subjects: number }>
  >({});
  const [alignmentsLoading, setAlignmentsLoading] = useState(false);

  // ── Load reference data ─────────────────────────────────────────────────────
  useEffect(() => {
    setIsLoading(true);
    Promise.allSettled([
      api.get<any>("/teachers", { page: 1, limit: 200 }),
      getGrades(),
      getSections(),
      api.get<ApiSubject[]>("/subjects"),
    ])
      .then(([teachersRes, gradesRes, sectionsRes, subjectsRes]) => {
        if (teachersRes.status === "fulfilled") {
          const data = (teachersRes.value as any).data ?? [];
          setTeachers(Array.isArray(data) ? data : []);
        }
        if (gradesRes.status === "fulfilled") {
          setGrades(gradesRes.value.items ?? gradesRes.value.data ?? []);
        }
        if (sectionsRes.status === "fulfilled") {
          setSections(sectionsRes.value.items ?? []);
        }
        if (subjectsRes.status === "fulfilled") {
          setSubjects((subjectsRes.value as any).data ?? []);
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  // ── Fetch each teacher's assigned classes/subjects up front ─────────────────
  useEffect(() => {
    if (teachers.length === 0) return;
    let cancelled = false;
    setAlignmentsLoading(true);
    Promise.allSettled(
      teachers.map((t) =>
        api
          .get<any>(`/academics/teacher-alignments/${t.id}`)
          .then((res) => ({
            id: t.id,
            sections: (res.data?.sectionIds ?? []).length,
            subjects: (res.data?.subjectIds ?? []).length,
          })),
      ),
    )
      .then((results) => {
        if (cancelled) return;
        const counts: Record<string, { sections: number; subjects: number }> = {};
        for (const r of results) {
          if (r.status === "fulfilled") {
            counts[r.value.id] = {
              sections: r.value.sections,
              subjects: r.value.subjects,
            };
          }
        }
        setAlignmentCounts(counts);
      })
      .finally(() => {
        if (!cancelled) setAlignmentsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [teachers]);

  const teacherName = (t: ApiTeacher) => `${t.firstName} ${t.lastName}`.trim();
  const gradeById = useMemo(
    () => Object.fromEntries(grades.map((g) => [g.id, g])),
    [grades],
  );

  // ── Directory derived ───────────────────────────────────────────────────────
  const departmentOptions = useMemo(
    () => [
      "All Departments",
      ...Array.from(
        new Set(teachers.map((t) => t.department).filter(Boolean) as string[]),
      ).sort(),
    ],
    [teachers],
  );

  const filteredTeachers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teachers.filter((t) => {
      const matchesSearch =
        q.length === 0 ||
        teacherName(t).toLowerCase().includes(q) ||
        (t.teacherId ?? "").toLowerCase().includes(q);
      const matchesDept =
        selectedDept === "All Departments" || t.department === selectedDept;
      const matchesAligned =
        !showUnalignedOnly || (alignmentCounts[t.id]?.sections ?? 0) === 0;
      return matchesSearch && matchesDept && matchesAligned;
    });
  }, [query, selectedDept, teachers, showUnalignedOnly, alignmentCounts]);

  const totalPages = Math.max(1, Math.ceil(filteredTeachers.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filteredTeachers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const stats = useMemo(() => {
    const depts = new Set(teachers.map((t) => t.department).filter(Boolean));
    const aligned = Object.values(alignmentCounts).filter(
      (c) => c.sections > 0,
    ).length;
    return {
      total: teachers.length,
      departments: depts.size,
      aligned,
      unaligned: teachers.length - aligned,
    };
  }, [teachers, alignmentCounts]);

  // ── Detail ──────────────────────────────────────────────────────────────────
  const selectedTeacher = teachers.find((t) => t.id === selectedTeacherId) ?? null;

  function openTeacherDetail(teacherId: string) {
    setSelectedTeacherId(teacherId);
    setDetailOpen(true);
    setDetailTab("assignments");
    setAssignGradeFilter("");
    setSaveMsg(null);
    setAlignmentLoading(true);
    api
      .get<any>(`/academics/teacher-alignments/${teacherId}`)
      .then((res) => {
        const data = res.data ?? {};
        setAlignment({
          sectionIds: data.sectionIds ?? [],
          subjectIds: data.subjectIds ?? [],
        });
        setPrimarySectionIds(data.primarySectionIds ?? []);
        setAlignmentCounts((prev) => ({
          ...prev,
          [teacherId]: {
            sections: (data.sectionIds ?? []).length,
            subjects: (data.subjectIds ?? []).length,
          },
        }));
      })
      .catch(() => {
        setAlignment({ sectionIds: [], subjectIds: [] });
        setPrimarySectionIds([]);
      })
      .finally(() => setAlignmentLoading(false));
  }

  async function toggleClassTeacher(sectionId: string) {
    const isPrimary = primarySectionIds.includes(sectionId);
    const teacherId = isPrimary ? null : selectedTeacherId;
    // Optimistic update
    setPrimarySectionIds((prev) =>
      isPrimary ? prev.filter((id) => id !== sectionId) : [...prev, sectionId],
    );
    try {
      await api.put("/academics/class-teacher", { sectionId, teacherId });
    } catch {
      // Revert on failure
      setPrimarySectionIds((prev) =>
        isPrimary ? [...prev, sectionId] : prev.filter((id) => id !== sectionId),
      );
    }
  }

  function closeTeacherDetail() {
    setDetailOpen(false);
    setSelectedTeacherId("");
  }

  function toggleSection(sectionId: string) {
    setAlignment((prev) => ({
      ...prev,
      sectionIds: prev.sectionIds.includes(sectionId)
        ? prev.sectionIds.filter((id) => id !== sectionId)
        : [...prev.sectionIds, sectionId],
    }));
  }

  function toggleSubject(subjectId: string) {
    setAlignment((prev) => ({
      ...prev,
      subjectIds: prev.subjectIds.includes(subjectId)
        ? prev.subjectIds.filter((id) => id !== subjectId)
        : [...prev.subjectIds, subjectId],
    }));
  }

  async function saveAlignment() {
    if (!selectedTeacherId) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      await api.put(`/academics/teacher-alignments/${selectedTeacherId}`, {
        sectionIds: alignment.sectionIds,
        subjectIds: alignment.subjectIds,
      });
      setAlignmentCounts((prev) => ({
        ...prev,
        [selectedTeacherId]: {
          sections: alignment.sectionIds.length,
          subjects: alignment.subjectIds.length,
        },
      }));
      setSaveMsg("Assignments saved successfully.");
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : "Failed to save assignments.");
    } finally {
      setSaving(false);
    }
  }

  // Sections / subjects grouped by grade for the editor
  const sectionsByGrade = useMemo(() => {
    const map = new Map<string, Section[]>();
    for (const s of sections) {
      const arr = map.get(s.gradeId) ?? [];
      arr.push(s);
      map.set(s.gradeId, arr);
    }
    return map;
  }, [sections]);

  const subjectsByGrade = useMemo(() => {
    const map = new Map<string, ApiSubject[]>();
    for (const s of subjects) {
      const arr = map.get(s.gradeId) ?? [];
      arr.push(s);
      map.set(s.gradeId, arr);
    }
    return map;
  }, [subjects]);

  const orderedGradeIds = useMemo(
    () =>
      [...grades]
        .sort((a, b) => (a.level ?? 0) - (b.level ?? 0))
        .map((g) => g.id),
    [grades],
  );

  // Grades that actually have classrooms or subjects (for the focus filter)
  const assignGradeIds = useMemo(
    () =>
      orderedGradeIds.filter(
        (gid) => (sectionsByGrade.get(gid)?.length ?? 0) > 0 || (subjectsByGrade.get(gid)?.length ?? 0) > 0,
      ),
    [orderedGradeIds, sectionsByGrade, subjectsByGrade],
  );
  const visibleGradeIds = assignGradeFilter ? [assignGradeFilter] : assignGradeIds;

  const detailInitials = selectedTeacher
    ? `${selectedTeacher.firstName?.[0] ?? ""}${selectedTeacher.lastName?.[0] ?? ""}`.toUpperCase()
    : "";

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Teacher Assignments"
        subtitle="Assign each teacher to the classrooms they teach and the subjects they deliver. Used across attendance, assessments, and report cards."
        breadcrumbs={["Academics", "Teacher Assignments"]}
      />

      {!detailOpen ? (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <SketchCard className="rounded-xl bg-white p-4">
              <p className="body-font text-xs text-zinc-400">Teachers</p>
              <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
                {isLoading ? "—" : stats.total}
              </p>
            </SketchCard>
            <SketchCard className="rounded-xl bg-white p-4">
              <p className="body-font text-xs text-zinc-400">Departments</p>
              <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
                {isLoading ? "—" : stats.departments}
              </p>
            </SketchCard>
            <SketchCard className="rounded-xl bg-white p-4">
              <p className="body-font text-xs text-zinc-400">Subjects</p>
              <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
                {subjects.length}
              </p>
            </SketchCard>
            <SketchCard className="rounded-xl bg-white p-4">
              <p className="body-font text-xs text-zinc-400">Classrooms</p>
              <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
                {sections.length}
              </p>
            </SketchCard>
          </section>

          <SketchCard
            title="Teacher Directory"
            className="rounded-xl border border-zinc-200/70 bg-white"
          >
            <div className="mb-4 grid gap-2 md:grid-cols-[1fr_auto_auto]">
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by teacher name or staff ID"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF] focus:bg-white"
              />
              <select
                value={selectedDept}
                onChange={(e) => {
                  setSelectedDept(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-zinc-600"
              >
                {departmentOptions.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              <button
                onClick={() => setShowUnalignedOnly((v) => !v)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 body-font text-sm ${
                  showUnalignedOnly
                    ? "border-[#406AAF]/40 bg-[#EEF4FB] text-[#2A4A73]"
                    : "border-zinc-200 bg-zinc-50 text-zinc-600"
                }`}
              >
                <Filter size={14} />
                {showUnalignedOnly ? "Showing unassigned" : "Unassigned only"}
              </button>
            </div>

            {isLoading ? (
              <p className="body-font py-8 text-center text-sm text-zinc-400">
                Loading teachers…
              </p>
            ) : filteredTeachers.length === 0 ? (
              <p className="body-font py-8 text-center text-sm text-zinc-400">
                {teachers.length === 0
                  ? "No teachers found. Register teachers first."
                  : "No teachers match your filters."}
              </p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-200 body-font text-sm">
                    <thead>
                      <tr className="text-left text-zinc-400">
                        {["Staff ID", "Teacher", "Department", "Specialization", "Assigned", ""].map(
                          (col) => (
                            <th key={col} className="px-4 py-2.5 font-medium">
                              {col}
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((teacher) => {
                        const counts = alignmentCounts[teacher.id];
                        return (
                          <tr
                            key={teacher.id}
                            className="border-t border-zinc-100 text-[#1A1020] transition-colors hover:bg-zinc-50"
                          >
                            <td className="px-4 py-3">
                              <span className="font-mono text-xs font-semibold text-zinc-500">
                                {teacher.teacherId ?? "—"}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#406AAF] text-white">
                                  <UserRound size={14} strokeWidth={2.2} />
                                </div>
                                <span className="font-semibold">{teacherName(teacher)}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-zinc-500">
                              {teacher.department || "—"}
                            </td>
                            <td className="px-4 py-3 text-zinc-500">
                              {teacher.specialization || "—"}
                            </td>
                            <td className="px-4 py-3">
                              {counts ? (
                                <AcademicsStatusBadge tone={counts.sections > 0 ? "success" : "neutral"}>
                                  {counts.sections} class{counts.sections === 1 ? "" : "es"} · {counts.subjects} subj
                                </AcademicsStatusBadge>
                              ) : (
                                <span className="body-font text-xs text-zinc-300">
                                  {alignmentsLoading ? "Loading…" : "—"}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <button
                                onClick={() => openTeacherDetail(teacher.id)}
                                className="inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020]"
                              >
                                Manage
                                <ChevronRight size={13} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex items-center justify-between gap-4 border-t border-zinc-100 pt-4">
                  <p className="body-font text-xs text-zinc-400">
                    Showing {(currentPage - 1) * PAGE_SIZE + 1}-
                    {Math.min(currentPage * PAGE_SIZE, filteredTeachers.length)} of{" "}
                    {filteredTeachers.length}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs text-zinc-600 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                      <button
                        key={n}
                        onClick={() => setPage(n)}
                        className={`h-7 w-7 rounded-lg body-font text-xs font-medium ${
                          n === currentPage
                            ? "bg-[#1A1020] text-white"
                            : "border border-zinc-200 text-zinc-500"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                    <button
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs text-zinc-600 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </SketchCard>
        </>
      ) : null}

      {/* ── Detail: teacher workspace ──────────────────────────────────────────── */}
      {detailOpen && selectedTeacher ? (
        <section className="space-y-4">
          {/* Header */}
          <SketchCard className="rounded-2xl bg-white p-4">
            <button
              onClick={closeTeacherDetail}
              className="inline-flex items-center gap-1 body-font text-xs font-semibold text-zinc-400 transition-colors hover:text-[#1A1020]"
            >
              <ChevronLeft size={13} /> Back to teacher directory
            </button>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#406AAF] text-sm font-bold text-white">
                  {detailInitials || <UserRound size={18} />}
                </div>
                <div>
                  <h3 className="atlas-font text-base font-black text-[#1A1020]">
                    {teacherName(selectedTeacher)}
                  </h3>
                  <p className="body-font text-xs text-zinc-500">
                    {selectedTeacher.department || "—"}
                    {selectedTeacher.specialization ? ` · ${selectedTeacher.specialization}` : ""}
                    {selectedTeacher.teacherId ? ` · ${selectedTeacher.teacherId}` : ""}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FB] px-2 py-0.5 body-font text-[11px] font-semibold text-[#406AAF]">
                      <School2 size={10} /> {alignment.sectionIds.length} class{alignment.sectionIds.length === 1 ? "" : "es"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FB] px-2 py-0.5 body-font text-[11px] font-semibold text-[#406AAF]">
                      <BookOpen size={10} /> {alignment.subjectIds.length} subject{alignment.subjectIds.length === 1 ? "" : "s"}
                    </span>
                    {primarySectionIds.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 body-font text-[11px] font-semibold text-amber-700">
                        <Star size={10} fill="currentColor" /> Class teacher of {primarySectionIds.length}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {detailTab === "assignments" && (
                <div className="flex items-center gap-2">
                  {saveMsg && (
                    <span
                      className={`body-font text-xs font-semibold ${
                        saveMsg.includes("success") ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {saveMsg}
                    </span>
                  )}
                  <button
                    onClick={saveAlignment}
                    disabled={saving || alignmentLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
                  >
                    <Save size={12} /> {saving ? "Saving…" : "Save Assignments"}
                  </button>
                </div>
              )}
            </div>

            {/* Tabs */}
            <div className="mt-4 inline-flex items-center gap-1 rounded-xl border border-zinc-200/70 bg-zinc-50 p-1">
              {(["assignments", "timetable"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setDetailTab(tab)}
                  className={`rounded-lg px-4 py-1.5 body-font text-xs font-semibold transition-all ${
                    detailTab === tab
                      ? "bg-white text-[#1A1020] shadow-sm"
                      : "text-zinc-400 hover:text-zinc-600"
                  }`}
                >
                  {tab === "assignments" ? "Classes & Subjects" : "Timetable"}
                </button>
              ))}
            </div>
          </SketchCard>

          {detailTab === "assignments" ? (
            <SketchCard className="rounded-2xl bg-white p-4">
              {alignmentLoading ? (
                <p className="py-8 text-center body-font text-sm text-zinc-400">Loading assignments…</p>
              ) : (
                <div className="space-y-4">
                  {/* Grade focus filter */}
                  {assignGradeIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="body-font text-[11px] font-semibold uppercase tracking-wide text-zinc-400 mr-1">
                        Grade
                      </span>
                      <button
                        onClick={() => setAssignGradeFilter("")}
                        className={`rounded-full px-3 py-1 body-font text-xs font-semibold transition-colors ${
                          assignGradeFilter === ""
                            ? "bg-[#406AAF] text-white"
                            : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                        }`}
                      >
                        All
                      </button>
                      {assignGradeIds.map((gid) => (
                        <button
                          key={gid}
                          onClick={() => setAssignGradeFilter(gid)}
                          className={`rounded-full px-3 py-1 body-font text-xs font-semibold transition-colors ${
                            assignGradeFilter === gid
                              ? "bg-[#406AAF] text-white"
                              : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                          }`}
                        >
                          {gradeById[gid]?.code ?? gradeById[gid]?.name ?? "Grade"}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Two columns: Classrooms | Subjects (filtered by grade) */}
                  <div className="grid gap-4 lg:grid-cols-2">
                    {/* Classrooms */}
                    <div className="rounded-xl border border-zinc-100 p-3">
                      <div className="mb-2 flex items-center gap-2">
                        <School2 size={14} className="text-[#406AAF]" />
                        <p className="body-font text-xs font-semibold text-zinc-600">Classrooms</p>
                        <span className="ml-auto rounded-full bg-zinc-100 px-2 py-0.5 body-font text-[10px] font-semibold text-zinc-500">
                          {alignment.sectionIds.length} selected
                        </span>
                      </div>
                      <div className="space-y-3">
                        {visibleGradeIds.map((gradeId) => {
                          const gradeSections = sectionsByGrade.get(gradeId) ?? [];
                          if (gradeSections.length === 0) return null;
                          return (
                            <div key={gradeId}>
                              <p className="mb-1 body-font text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                                {gradeById[gradeId]?.name ?? "Grade"}
                              </p>
                              <div className="grid gap-1.5 sm:grid-cols-2">
                                {gradeSections.map((s) => {
                                  const checked = alignment.sectionIds.includes(s.id);
                                  const isClassTeacher = primarySectionIds.includes(s.id);
                                  return (
                                    <div
                                      key={s.id}
                                      className={`flex items-center gap-1 rounded-lg border px-2.5 py-2 body-font text-xs transition-colors ${
                                        checked
                                          ? "border-[#427AB5]/40 bg-[#EEF4FB]"
                                          : "border-zinc-200 bg-white hover:border-zinc-300"
                                      }`}
                                    >
                                      <label className="flex flex-1 cursor-pointer items-center gap-2 min-w-0">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() => toggleSection(s.id)}
                                          className="h-4 w-4 shrink-0 accent-[#406AAF]"
                                        />
                                        <span className="truncate font-semibold text-[#1A1020]">
                                          {gradeById[gradeId]?.code ?? ""} {s.name}
                                        </span>
                                      </label>
                                      {checked && (
                                        <button
                                          type="button"
                                          onClick={() => toggleClassTeacher(s.id)}
                                          title={
                                            isClassTeacher
                                              ? "Class teacher — click to remove"
                                              : "Make class teacher of this class"
                                          }
                                          className={`shrink-0 rounded-md p-1 transition-colors ${
                                            isClassTeacher
                                              ? "text-amber-500 hover:text-amber-600"
                                              : "text-zinc-300 hover:text-zinc-500"
                                          }`}
                                        >
                                          <Star size={14} fill={isClassTeacher ? "currentColor" : "none"} />
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                        {sections.length === 0 && (
                          <p className="body-font text-xs text-zinc-400">No classrooms available.</p>
                        )}
                      </div>
                    </div>

                    {/* Subjects */}
                    <div className="rounded-xl border border-zinc-100 p-3">
                      <div className="mb-2 flex items-center gap-2">
                        <BookOpen size={14} className="text-[#406AAF]" />
                        <p className="body-font text-xs font-semibold text-zinc-600">Subjects</p>
                        <span className="ml-auto rounded-full bg-zinc-100 px-2 py-0.5 body-font text-[10px] font-semibold text-zinc-500">
                          {alignment.subjectIds.length} selected
                        </span>
                      </div>
                      <div className="space-y-3">
                        {visibleGradeIds.map((gradeId) => {
                          const gradeSubjects = subjectsByGrade.get(gradeId) ?? [];
                          if (gradeSubjects.length === 0) return null;
                          return (
                            <div key={gradeId}>
                              <p className="mb-1 body-font text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                                {gradeById[gradeId]?.name ?? "Grade"}
                              </p>
                              <div className="grid gap-1.5 sm:grid-cols-2">
                                {gradeSubjects.map((s) => {
                                  const checked = alignment.subjectIds.includes(s.id);
                                  return (
                                    <label
                                      key={s.id}
                                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 body-font text-xs transition-colors ${
                                        checked
                                          ? "border-[#427AB5]/40 bg-[#EEF4FB]"
                                          : "border-zinc-200 bg-white hover:border-zinc-300"
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => toggleSubject(s.id)}
                                        className="h-4 w-4 accent-[#406AAF]"
                                      />
                                      <span className="font-semibold text-[#1A1020]">{s.name}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                        {subjects.length === 0 && (
                          <p className="body-font text-xs text-zinc-400">
                            No subjects yet. Create subjects under Academics → Subjects.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="body-font text-[11px] text-zinc-400">
                    Tip: tap the <Star size={10} className="inline align-text-bottom text-amber-500" /> on a
                    selected classroom to make this teacher its class teacher (homeroom). Selected subjects
                    must belong to the grade of at least one selected classroom.
                  </p>
                </div>
              )}
            </SketchCard>
          ) : (
            <SketchCard className="rounded-2xl bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="atlas-font text-sm font-black text-[#1A1020]">Weekly Timetable</h3>
                <p className="body-font text-xs text-zinc-400">
                  Schedule this teacher’s lessons — they appear on each classroom’s timetable automatically.
                </p>
              </div>
              <TeacherTimetableBuilder teacherId={selectedTeacherId} />
            </SketchCard>
          )}
        </section>
      ) : null}
    </div>
  );
}
