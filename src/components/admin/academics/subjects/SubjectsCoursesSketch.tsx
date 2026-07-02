"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { getGrades, type Grade } from "@/lib/classrooms";
import {
  BookOpen,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import GradeLevelPills from "@/components/admin/academics/shared/GradeLevelPills";

// ─── Types ────────────────────────────────────────────────────────────────────

type ApiSubject = {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  gradeId: string;
  grade?: { id: string; name: string; code?: string } | null;
};

type SubjectDraft = {
  name: string;
  code: string;
  gradeId: string;
  description: string;
};

const EMPTY_DRAFT: SubjectDraft = { name: "", code: "", gradeId: "", description: "" };

// ─── Component ────────────────────────────────────────────────────────────────

export default function SubjectsCoursesSketch() {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<ApiSubject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [gradeFilter, setGradeFilter] = useState<string>("");
  const [search, setSearch] = useState("");

  // Create / edit form
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<SubjectDraft>(EMPTY_DRAFT);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // ── Data loading ────────────────────────────────────────────────────────────
  const loadSubjects = () => {
    setIsLoading(true);
    api
      .get<ApiSubject[]>("/subjects")
      .then((res) => {
        const items = (res as unknown as { data: ApiSubject[] }).data ?? [];
        setSubjects(Array.isArray(items) ? items : []);
      })
      .catch(() => setSubjects([]))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    getGrades()
      .then((res) => setGrades(res.items ?? res.data ?? []))
      .catch(() => setGrades([]));
    loadSubjects();
  }, []);

  // ── Derived ─────────────────────────────────────────────────────────────────
  const gradeById = useMemo(
    () => Object.fromEntries(grades.map((g) => [g.id, g])),
    [grades],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects.filter((s) => {
      const gradeMatch = !gradeFilter || s.gradeId === gradeFilter;
      const searchMatch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q);
      return gradeMatch && searchMatch;
    });
  }, [subjects, gradeFilter, search]);

  const stats = useMemo(
    () => ({
      total: subjects.length,
      gradesCovered: new Set(subjects.map((s) => s.gradeId)).size,
    }),
    [subjects],
  );

  // ── Handlers ────────────────────────────────────────────────────────────────
  function openCreate() {
    setEditingId(null);
    setDraft({ ...EMPTY_DRAFT, gradeId: gradeFilter || grades[0]?.id || "" });
    setFormError(null);
    setShowForm(true);
  }

  function openEdit(subject: ApiSubject) {
    setEditingId(subject.id);
    setDraft({
      name: subject.name,
      code: subject.code,
      gradeId: subject.gradeId,
      description: subject.description ?? "",
    });
    setFormError(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setFormError(null);
  }

  async function submitForm() {
    if (!draft.name.trim() || !draft.code.trim() || !draft.gradeId) {
      setFormError("Name, code, and grade are required.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    const payload = {
      name: draft.name.trim(),
      code: draft.code.trim().toUpperCase(),
      gradeId: draft.gradeId,
      description: draft.description.trim() || undefined,
    };
    try {
      if (editingId) {
        await api.patch(`/subjects/${editingId}`, payload);
      } else {
        await api.post("/subjects", payload);
      }
      closeForm();
      loadSubjects();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save subject.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteSubject(subject: ApiSubject) {
    if (
      !window.confirm(
        `Delete subject "${subject.name}" (${subject.code})? This cannot be undone.`,
      )
    )
      return;
    try {
      await api.delete(`/subjects/${subject.id}`);
      setSubjects((prev) => prev.filter((s) => s.id !== subject.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete subject.");
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Subjects"
        subtitle="Create and manage subjects per grade. Subjects can be assigned to teachers and used across assessments and report cards."
        breadcrumbs={["Academics", "Subjects"]}
        actions={
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white hover:bg-zinc-800"
          >
            <Plus size={13} /> New Subject
          </button>
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 body-font text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      {/* Stats */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Total Subjects</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
            {isLoading ? "—" : stats.total}
          </p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Grades Covered</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
            {isLoading ? "—" : stats.gradesCovered}
          </p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Grades Available</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
            {grades.length}
          </p>
        </SketchCard>
      </section>

      {/* Create / edit form */}
      {showForm && (
        <SketchCard className="rounded-xl bg-white border border-zinc-200/70 p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="atlas-font text-sm font-black text-[#1A1020]">
              {editingId ? "Edit Subject" : "New Subject"}
            </p>
            <button
              onClick={closeForm}
              className="text-zinc-400 hover:text-zinc-600"
            >
              <X size={15} />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="body-font text-[11px] text-zinc-500">Subject name *</span>
              <input
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                placeholder="e.g. Mathematics"
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
              />
            </label>
            <label className="space-y-1">
              <span className="body-font text-[11px] text-zinc-500">Code *</span>
              <input
                value={draft.code}
                onChange={(e) => setDraft((d) => ({ ...d, code: e.target.value }))}
                placeholder="e.g. MATH"
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs uppercase outline-none focus:border-[#427AB5]"
              />
            </label>
            <label className="space-y-1">
              <span className="body-font text-[11px] text-zinc-500">Grade *</span>
              <select
                value={draft.gradeId}
                onChange={(e) => setDraft((d) => ({ ...d, gradeId: e.target.value }))}
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
              >
                <option value="">Select grade</option>
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="body-font text-[11px] text-zinc-500">Description</span>
              <input
                value={draft.description}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, description: e.target.value }))
                }
                placeholder="Optional"
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
              />
            </label>
          </div>
          {formError && (
            <p className="mt-2 body-font text-xs font-semibold text-rose-600">
              {formError}
            </p>
          )}
          <div className="mt-3 flex justify-end gap-2">
            <button
              onClick={closeForm}
              className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              onClick={submitForm}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
            >
              <Save size={12} />
              {submitting ? "Saving…" : editingId ? "Save Changes" : "Create Subject"}
            </button>
          </div>
        </SketchCard>
      )}

      {/* Filters */}
      <SketchCard className="rounded-xl border border-zinc-200/70 bg-white">
        <div className="space-y-3">
          {grades.length > 0 && (
            <GradeLevelPills grades={grades} value={gradeFilter} onChange={setGradeFilter} allLabel="All" />
          )}
          <div className="relative">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject name or code…"
              className="w-full rounded-lg border border-zinc-200 bg-white pl-8 pr-3 py-2 body-font text-xs outline-none focus:border-[#406AAF]"
            />
          </div>
        </div>
      </SketchCard>

      {/* Subjects table */}
      <SketchCard className="rounded-xl bg-white p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-160 body-font text-xs">
            <thead>
              <tr className="text-left text-zinc-400">
                {["Code", "Subject", "Grade", "Description", ""].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center body-font text-sm text-zinc-400">
                    Loading subjects…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center body-font text-sm text-zinc-400">
                    {subjects.length === 0
                      ? "No subjects yet. Create your first subject."
                      : "No subjects match the current filters."}
                  </td>
                </tr>
              ) : (
                filtered.map((subject) => {
                  const grade =
                    subject.grade ?? gradeById[subject.gradeId] ?? null;
                  return (
                    <tr
                      key={subject.id}
                      className="border-t border-zinc-100 text-[#1A1020] hover:bg-zinc-50 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-semibold">
                        {subject.code}
                      </td>
                      <td className="px-4 py-3 font-semibold">{subject.name}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FB] px-2 py-0.5 body-font text-[10px] font-semibold text-[#406AAF]">
                          <BookOpen size={9} /> {grade?.name ?? "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-500 max-w-72 truncate">
                        {subject.description || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => openEdit(subject)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1 body-font text-[11px] font-semibold text-zinc-500 hover:bg-zinc-50"
                          >
                            <Pencil size={11} /> Edit
                          </button>
                          <button
                            onClick={() => deleteSubject(subject)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 body-font text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </SketchCard>
    </div>
  );
}
