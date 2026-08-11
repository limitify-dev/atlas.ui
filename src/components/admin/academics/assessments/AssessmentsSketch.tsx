"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { getGrades, getSections, type Grade, type Section } from "@/lib/classrooms";
import {
  BookCheck,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";
import GradeLevelPills from "@/components/admin/academics/shared/GradeLevelPills";

// ─── Types ────────────────────────────────────────────────────────────────────

type AssessmentKind = "Formative" | "Summative";
type ApiStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

// Formative = academic assignment, Summative = academic exam
type AssessmentItem = {
  id: string;
  recordType: "exam" | "assignment";
  title: string;
  term: string;
  gradeId: string;
  classLevel: string;
  subjectId?: string;
  course: string;
  sectionId?: string;
  kind: AssessmentKind;
  method: string;
  scheduledDate: string;
  rubricText: string;
  weight: number;
  status: ApiStatus;
};

type ApiSubject = { id: string; name: string; code: string; gradeId: string };

type CreateDraft = {
  kind: AssessmentKind;
  title: string;
  term: string;
  gradeId: string;
  sectionId: string;
  subjectId: string;
  date: string;
  description: string;
  maxScore: number;
};

const termOptions = ["Term 1, 2026", "Term 2, 2026", "Term 3, 2026"];
const termFilterOptions = ["All Terms", ...termOptions];

const rebRequiredChecks = [
  "Alignment with learning outcomes",
  "Age-appropriate difficulty",
  "Adequate time for completion",
  "Clear rubric or marking scheme",
  "Inclusive assessment design",
];

const kindTone = (kind: AssessmentKind): "primary" | "success" =>
  kind === "Formative" ? "primary" : "success";

const statusTone = (status: ApiStatus): "neutral" | "success" =>
  status === "PUBLISHED" ? "success" : "neutral";

const statusLabel = (status: ApiStatus): string =>
  status === "PUBLISHED" ? "Published" : status === "ARCHIVED" ? "Archived" : "Draft";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function emptyDraft(term: string): CreateDraft {
  return {
    kind: "Summative",
    title: "",
    term,
    gradeId: "",
    sectionId: "",
    subjectId: "",
    date: todayIso(),
    description: "",
    maxScore: 100,
  };
}

// ─── Pill selector primitives (matches Attendance's classroom selector) ───────

function PillButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center rounded-xl border px-3.5 py-2 body-font text-sm font-semibold transition-colors focus:outline-none ${
        active
          ? "border-[#427AB5] bg-[#427AB5] text-white"
          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
      }`}
    >
      {label}
    </button>
  );
}

function SelectorRow({ label, children }: { label: string; children: React.ReactNode }) {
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

export default function AssessmentsSketch() {
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTerm, setSelectedTerm] = useState(termFilterOptions[0]);
  const [selectedKind, setSelectedKind] = useState<"All" | AssessmentKind>("All");
  const [selectedGradeId, setSelectedGradeId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [filterSections, setFilterSections] = useState<Section[]>([]);
  const [isLoadingFilterSections, setIsLoadingFilterSections] = useState(false);
  const [courseQuery, setCourseQuery] = useState("");
  const [selectedAssessmentId, setSelectedAssessmentId] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [savingDetail, setSavingDetail] = useState(false);

  // Reference data for the create form
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<ApiSubject[]>([]);
  const [formSections, setFormSections] = useState<Section[]>([]);

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [draft, setDraft] = useState<CreateDraft>(emptyDraft(termOptions[0]));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // ── Loaders ───────────────────────────────────────────────────────────────
  function buildClassLevel(item: any): string {
    const gradeCode = item.grade?.code ?? "";
    const gradeName = item.grade?.name ?? "";
    const sectionName = item.section?.name ?? "";
    if (gradeCode && sectionName) return `${gradeCode}${sectionName}`;
    if (gradeName && sectionName) return `${gradeName} ${sectionName}`;
    if (gradeName) return gradeName;
    return "—";
  }

  function mapExam(e: any): AssessmentItem {
    return {
      id: e.id,
      recordType: "exam",
      title: e.title,
      term: e.term || termOptions[0],
      gradeId: e.gradeId,
      classLevel: buildClassLevel(e),
      subjectId: e.subjectId,
      course: e.subject?.name || "General",
      sectionId: e.sectionId,
      kind: "Summative",
      method: "Exam",
      scheduledDate: (e.examDate || e.createdAt || "").slice(0, 10),
      rubricText: e.description || "",
      weight: 100,
      status: e.status || "DRAFT",
    };
  }
  function mapAssignment(a: any): AssessmentItem {
    return {
      id: a.id,
      recordType: "assignment",
      title: a.title,
      term: a.term || termOptions[0],
      gradeId: a.gradeId,
      classLevel: buildClassLevel(a),
      subjectId: a.subjectId,
      course: a.subject?.name || "General",
      sectionId: a.sectionId,
      kind: "Formative",
      method: "Assignment",
      scheduledDate: (a.dueDate || a.createdAt || "").slice(0, 10),
      rubricText: a.description || "",
      weight: a.maxScore ?? 10,
      status: a.status || "DRAFT",
    };
  }

  function loadAssessments() {
    setIsLoading(true);
    Promise.allSettled([
      api.get<any[]>("/academics/exams"),
      api.get<any[]>("/academics/assignments"),
    ])
      .then(([examsRes, assignmentsRes]) => {
        const exams =
          examsRes.status === "fulfilled" && Array.isArray(examsRes.value.data)
            ? examsRes.value.data.map(mapExam)
            : [];
        const assignments =
          assignmentsRes.status === "fulfilled" &&
          Array.isArray(assignmentsRes.value.data)
            ? assignmentsRes.value.data.map(mapAssignment)
            : [];
        const merged = [...exams, ...assignments];
        setAssessments(merged);
        if (merged.length > 0 && !selectedAssessmentId)
          setSelectedAssessmentId(merged[0].id);
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    loadAssessments();
    getGrades()
      .then((res) => setGrades(res.items ?? res.data ?? []))
      .catch(() => setGrades([]));
    api
      .get<ApiSubject[]>("/subjects")
      .then((res) => setSubjects((res as any).data ?? []))
      .catch(() => setSubjects([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load sections for the grade chosen in the create form
  useEffect(() => {
    if (!draft.gradeId) {
      setFormSections([]);
      return;
    }
    getSections(draft.gradeId)
      .then((res) => setFormSections(res.items ?? []))
      .catch(() => setFormSections([]));
  }, [draft.gradeId]);

  // Load sections for the grade chosen in the register's classroom filter
  useEffect(() => {
    setSelectedSectionId("");
    if (!selectedGradeId) {
      setFilterSections([]);
      return;
    }
    setIsLoadingFilterSections(true);
    getSections(selectedGradeId)
      .then((res) => setFilterSections(res.items ?? []))
      .catch(() => setFilterSections([]))
      .finally(() => setIsLoadingFilterSections(false));
  }, [selectedGradeId]);

  function clearFilters() {
    setSelectedGradeId("");
    setSelectedTerm(termFilterOptions[0]);
    setSelectedKind("All");
    setCourseQuery("");
  }

  const subjectsForGrade = useMemo(
    () => (draft.gradeId ? subjects.filter((s) => s.gradeId === draft.gradeId) : subjects),
    [subjects, draft.gradeId],
  );

  const filteredAssessments = useMemo(() => {
    const query = courseQuery.trim().toLowerCase();
    return assessments.filter((assessment) => {
      const termMatch = selectedTerm === "All Terms" || assessment.term === selectedTerm;
      const kindMatch = selectedKind === "All" || assessment.kind === selectedKind;
      const gradeMatch = !selectedGradeId || assessment.gradeId === selectedGradeId;
      const sectionMatch = !selectedSectionId || assessment.sectionId === selectedSectionId;
      const courseMatch =
        query.length === 0 ||
        assessment.course.toLowerCase().includes(query) ||
        assessment.title.toLowerCase().includes(query);
      return termMatch && kindMatch && gradeMatch && sectionMatch && courseMatch;
    });
  }, [
    assessments,
    selectedTerm,
    selectedKind,
    selectedGradeId,
    selectedSectionId,
    courseQuery,
  ]);

  const selectedAssessment =
    assessments.find((assessment) => assessment.id === selectedAssessmentId) ??
    filteredAssessments[0] ??
    null;

  const summary = {
    total: filteredAssessments.length,
    formative: filteredAssessments.filter((a) => a.kind === "Formative").length,
    summative: filteredAssessments.filter((a) => a.kind === "Summative").length,
    drafts: filteredAssessments.filter((a) => a.status === "DRAFT").length,
  };

  // ── Local edits in the workspace ────────────────────────────────────────────
  const updateAssessment = <K extends keyof AssessmentItem>(
    id: string,
    key: K,
    value: AssessmentItem[K],
  ) => {
    setAssessments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [key]: value } : item)),
    );
  };

  const openAssessmentWorkspace = (assessmentId: string) => {
    setSelectedAssessmentId(assessmentId);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setDetailOpen(true);
        setDetailVisible(true);
      }),
    );
  };

  const closeAssessmentWorkspace = () => {
    setDetailVisible(false);
    setTimeout(() => setDetailOpen(false), 200);
  };

  // ── Persist workspace changes ───────────────────────────────────────────────
  async function saveDetail() {
    if (!selectedAssessment) return;
    setSavingDetail(true);
    const path =
      selectedAssessment.recordType === "exam"
        ? `/academics/exams/${selectedAssessment.id}`
        : `/academics/assignments/${selectedAssessment.id}`;
    try {
      await api.patch(path, {
        description: selectedAssessment.rubricText,
        status: selectedAssessment.status,
      });
      loadAssessments();
    } finally {
      setSavingDetail(false);
    }
  }

  // ── Create ──────────────────────────────────────────────────────────────────
  function openCreate() {
    const draftTerm = selectedTerm === "All Terms" ? termOptions[0] : selectedTerm;
    setDraft(emptyDraft(draftTerm));
    setFormError(null);
    setShowCreate(true);
  }

  async function submitCreate() {
    if (!draft.title.trim()) {
      setFormError("Title is required.");
      return;
    }
    if (!draft.gradeId) {
      setFormError("Grade is required.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      if (draft.kind === "Summative") {
        await api.post("/academics/exams", {
          title: draft.title.trim(),
          term: draft.term,
          examDate: new Date(draft.date).toISOString(),
          gradeId: draft.gradeId,
          sectionId: draft.sectionId || undefined,
          subjectId: draft.subjectId || undefined,
          description: draft.description.trim() || undefined,
          status: "PUBLISHED",
        });
      } else {
        await api.post("/academics/assignments", {
          title: draft.title.trim(),
          term: draft.term,
          dueDate: new Date(draft.date).toISOString(),
          gradeId: draft.gradeId,
          sectionId: draft.sectionId || undefined,
          subjectId: draft.subjectId || undefined,
          maxScore: draft.maxScore,
          description: draft.description.trim() || undefined,
          status: "PUBLISHED",
        });
      }
      setShowCreate(false);
      loadAssessments();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create assessment.");
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteAssessment(item: AssessmentItem) {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    const path =
      item.recordType === "exam"
        ? `/academics/exams/${item.id}`
        : `/academics/assignments/${item.id}`;
    try {
      await api.delete(path);
      setAssessments((prev) => prev.filter((a) => a.id !== item.id));
      if (selectedAssessmentId === item.id) closeAssessmentWorkspace();
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Assessments"
        subtitle="Create and manage formative (assignments) and summative (exams) assessments per class and subject, with rubric authoring."
        breadcrumbs={["Academics", "Assessments"]}
        actions={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white hover:bg-zinc-800"
          >
            <Plus size={13} /> New Assessment
          </button>
        }
      />

      {/* ── Create modal ──────────────────────────────────────────────────────── */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 p-4 sm:p-8">
          <SketchCard className="w-full max-w-lg rounded-2xl bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="atlas-font text-base font-black text-[#1A1020]">New Assessment</h3>
              <button onClick={() => setShowCreate(false)} className="text-zinc-400 hover:text-zinc-600">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
                {(["Summative", "Formative"] as AssessmentKind[]).map((k) => (
                  <button
                    key={k}
                    onClick={() => setDraft((d) => ({ ...d, kind: k }))}
                    className={`px-4 py-2 body-font text-xs font-semibold transition-colors ${
                      draft.kind === k ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50"
                    }`}
                  >
                    {k === "Summative" ? "Summative (Exam)" : "Formative (Assignment)"}
                  </button>
                ))}
              </div>

              <label className="block space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Title *</span>
                <input
                  value={draft.title}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                  placeholder="e.g. End of Term Mathematics Exam"
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">Grade *</span>
                  <select
                    value={draft.gradeId}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, gradeId: e.target.value, sectionId: "", subjectId: "" }))
                    }
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                  >
                    <option value="">Select grade</option>
                    {grades.map((g) => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">Section (optional)</span>
                  <select
                    value={draft.sectionId}
                    onChange={(e) => setDraft((d) => ({ ...d, sectionId: e.target.value }))}
                    disabled={!draft.gradeId}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5] disabled:bg-zinc-50"
                  >
                    <option value="">All sections</option>
                    {formSections.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">Subject (optional)</span>
                  <select
                    value={draft.subjectId}
                    onChange={(e) => setDraft((d) => ({ ...d, subjectId: e.target.value }))}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                  >
                    <option value="">General</option>
                    {subjectsForGrade.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">Term</span>
                  <select
                    value={draft.term}
                    onChange={(e) => setDraft((d) => ({ ...d, term: e.target.value }))}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                  >
                    {termOptions.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">
                    {draft.kind === "Summative" ? "Exam date" : "Due date"}
                  </span>
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                  />
                </label>
                {draft.kind === "Formative" && (
                  <label className="space-y-1">
                    <span className="body-font text-[11px] text-zinc-500">Max score</span>
                    <input
                      type="number"
                      min={1}
                      value={draft.maxScore}
                      onChange={(e) => setDraft((d) => ({ ...d, maxScore: Number(e.target.value) }))}
                      className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                    />
                  </label>
                )}
              </div>

              <label className="block space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Description / rubric notes</span>
                <textarea
                  value={draft.description}
                  onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                  rows={3}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                />
              </label>

              {formError && (
                <p className="body-font text-xs font-semibold text-rose-600">{formError}</p>
              )}
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                onClick={submitCreate}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
              >
                <Save size={12} /> {submitting ? "Creating…" : "Create Assessment"}
              </button>
            </div>
          </SketchCard>
        </div>
      )}

      {!detailOpen ? (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SketchCard className="rounded-xl bg-white p-4">
            <p className="body-font text-xs text-zinc-400">Assessments (Filtered)</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{summary.total}</p>
          </SketchCard>
          <SketchCard className="rounded-xl bg-white p-4">
            <p className="body-font text-xs text-zinc-400">Formative</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{summary.formative}</p>
          </SketchCard>
          <SketchCard className="rounded-xl bg-white p-4">
            <p className="body-font text-xs text-zinc-400">Summative</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{summary.summative}</p>
          </SketchCard>
          <SketchCard className="rounded-xl bg-white p-4">
            <p className="body-font text-xs text-zinc-400">Drafts</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{summary.drafts}</p>
          </SketchCard>
        </section>
      ) : null}

      {!detailOpen ? (
        <>
          {/* ── Classroom selector (matches Attendance) ─────────────────── */}
          <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <p className="body-font text-xs font-semibold text-zinc-500 uppercase tracking-wide">
                Filter Assessments
              </p>
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-1 body-font text-xs text-zinc-400 hover:text-zinc-600"
              >
                <X size={11} /> Clear
              </button>
            </div>

            <div className="space-y-3">
              <GradeLevelPills
                grades={grades}
                value={selectedGradeId}
                onChange={setSelectedGradeId}
                allLabel="All Grades"
              />

              {selectedGradeId && !isLoadingFilterSections && filterSections.length > 0 && (
                <SelectorRow label="Class">
                  <PillButton
                    label="All"
                    active={selectedSectionId === ""}
                    onClick={() => setSelectedSectionId("")}
                  />
                  {filterSections.map((s) => (
                    <PillButton
                      key={s.id}
                      label={s.name}
                      active={selectedSectionId === s.id}
                      onClick={() => setSelectedSectionId(s.id)}
                    />
                  ))}
                </SelectorRow>
              )}

              <SelectorRow label="Term">
                {termFilterOptions.map((term) => (
                  <PillButton
                    key={term}
                    label={term}
                    active={selectedTerm === term}
                    onClick={() => setSelectedTerm(term)}
                  />
                ))}
              </SelectorRow>

              <SelectorRow label="Kind">
                {(["All", "Formative", "Summative"] as const).map((k) => (
                  <PillButton
                    key={k}
                    label={k}
                    active={selectedKind === k}
                    onClick={() => setSelectedKind(k)}
                  />
                ))}
              </SelectorRow>
            </div>
          </SketchCard>

          {/* ── Search ────────────────────────────────────────────────── */}
          <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
            <div className="flex flex-col">
              <label className="body-font text-xs text-zinc-500">
                Search course or assessment
              </label>
              <input
                value={courseQuery}
                onChange={(e) => setCourseQuery(e.target.value)}
                placeholder="e.g. Mathematics, End of Term Exam…"
                className="mt-1 block w-full max-w-sm rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 focus:border-[#427AB5]"
              />
            </div>
          </SketchCard>
        </>
      ) : null}

      {!detailOpen ? (
        <section className="grid gap-4">
          <SketchCard className="rounded-xl bg-white p-0">
            <div className="border-b border-zinc-100 px-4 py-3">
              <h3 className="atlas-font text-sm font-black text-[#1A1020]">Assessment Register</h3>
              <p className="body-font mt-1 text-xs text-zinc-500">
                Per class and per subject, covering both formative and summative plans.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-245 body-font text-xs">
                <thead>
                  <tr className="text-left text-zinc-400">
                    {["Assessment", "Class", "Subject", "Kind", "Date", "Status", ""].map((head) => (
                      <th key={head} className="px-4 py-3 font-medium">
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center body-font text-sm text-zinc-400">
                        Loading assessments…
                      </td>
                    </tr>
                  ) : filteredAssessments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-zinc-400">
                        No assessments found. Create one with “New Assessment”.
                      </td>
                    </tr>
                  ) : (
                    filteredAssessments.map((assessment) => (
                      <tr
                        key={assessment.id}
                        onClick={() => openAssessmentWorkspace(assessment.id)}
                        className={`cursor-pointer border-t border-zinc-100 text-[#1A1020] transition-colors hover:bg-zinc-50 ${
                          selectedAssessment?.id === assessment.id ? "bg-[#F7FAFF]" : ""
                        }`}
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold">{assessment.title}</p>
                          <p className="mt-0.5 text-[11px] text-zinc-500">{assessment.method}</p>
                        </td>
                        <td className="px-4 py-3 text-zinc-500">{assessment.classLevel}</td>
                        <td className="px-4 py-3 text-zinc-500">{assessment.course}</td>
                        <td className="px-4 py-3">
                          <AcademicsStatusBadge tone={kindTone(assessment.kind)}>
                            {assessment.kind}
                          </AcademicsStatusBadge>
                        </td>
                        <td className="px-4 py-3 text-zinc-500">{assessment.scheduledDate || "—"}</td>
                        <td className="px-4 py-3">
                          <AcademicsStatusBadge tone={statusTone(assessment.status)}>
                            {statusLabel(assessment.status)}
                          </AcademicsStatusBadge>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteAssessment(assessment);
                            }}
                            className="inline-flex items-center rounded-lg border border-rose-200 px-2 py-1 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 size={11} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </SketchCard>
        </section>
      ) : null}

      {detailOpen ? (
        <section
          className={`space-y-4 rounded-2xl bg-white p-5 sm:p-6 transition-all duration-200 ease-out ${
            detailVisible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <SketchCard className="rounded-xl bg-white p-4">
            <div className="mb-3">
              <button
                onClick={closeAssessmentWorkspace}
                className="inline-flex items-center gap-1 body-font text-xs font-semibold text-zinc-400 transition-colors hover:text-[#1A1020]"
              >
                <ChevronLeft size={13} />
                Back to assessment register
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
              <div>
                <h3 className="atlas-font text-sm font-black text-[#1A1020]">Assessment Workspace</h3>
                <p className="body-font mt-1 text-xs text-zinc-500">Detail, status, and rubric authoring.</p>
              </div>
              <button
                onClick={saveDetail}
                disabled={savingDetail}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
                type="button"
              >
                <Save size={12} />
                {savingDetail ? "Saving…" : "Save"}
              </button>
            </div>

            {selectedAssessment ? (
              <div className="mt-3 space-y-3">
                <div>
                  <p className="atlas-font text-sm font-black text-[#1A1020]">{selectedAssessment.title}</p>
                  <p className="body-font mt-1 text-xs text-zinc-500">
                    {selectedAssessment.classLevel} · {selectedAssessment.course} · {selectedAssessment.method}
                  </p>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="body-font text-[11px] text-zinc-500">Status</span>
                    <select
                      value={selectedAssessment.status}
                      onChange={(e) =>
                        updateAssessment(selectedAssessment.id, "status", e.target.value as ApiStatus)
                      }
                      className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs"
                    >
                      <option value="DRAFT">Draft</option>
                      <option value="PUBLISHED">Published</option>
                      <option value="ARCHIVED">Archived</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="body-font text-[11px] text-zinc-500">
                      {selectedAssessment.recordType === "assignment" ? "Max score" : "Weight (%)"}
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={selectedAssessment.weight}
                      onChange={(e) => updateAssessment(selectedAssessment.id, "weight", Number(e.target.value))}
                      className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">Rubric / Description</span>
                  <textarea
                    value={selectedAssessment.rubricText}
                    onChange={(e) => updateAssessment(selectedAssessment.id, "rubricText", e.target.value)}
                    rows={5}
                    placeholder="Write rubric guidance for this assessment"
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#406AAF]"
                  />
                </label>
              </div>
            ) : (
              <p className="mt-3 body-font text-xs text-zinc-500">
                Select an assessment from the register to edit details and rubric.
              </p>
            )}
          </SketchCard>

          <SketchCard className="rounded-xl bg-white p-4">
            <div className="mb-2 flex items-center gap-2">
              <ShieldCheck size={14} className="text-emerald-600" />
              <h3 className="atlas-font text-sm font-black text-[#1A1020]">CBC/REB Compliance</h3>
            </div>
            <div className="space-y-2">
              {rebRequiredChecks.map((check) => (
                <div key={check} className="flex items-start gap-2 rounded-lg bg-zinc-50 px-3 py-2">
                  <BookCheck size={13} className="mt-0.5 text-[#406AAF]" />
                  <p className="body-font text-xs text-zinc-600">{check}</p>
                </div>
              ))}
            </div>
          </SketchCard>

          <SketchCard className="rounded-xl bg-white p-4">
            <div className="mb-2 flex items-center gap-2">
              <CalendarClock size={14} className="text-[#406AAF]" />
              <h3 className="atlas-font text-sm font-black text-[#1A1020]">Scheduling Notes</h3>
            </div>
            <p className="body-font text-xs text-zinc-600">
              Formative assessments (assignments) are continuous and class-level. Summative assessments (exams)
              follow term windows and publish immediately once created.
            </p>
          </SketchCard>
        </section>
      ) : null}
    </div>
  );
}
