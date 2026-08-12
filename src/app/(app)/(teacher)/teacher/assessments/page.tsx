"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Link, Plus } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import { TableSkeleton } from "@/components/ui/Skeletons";
import { api } from "@/lib/api";
import { getMyTeacherProfile, type MyTeacherProfile } from "@/lib/teacher-portal";
import type { StudentGrade } from "@/lib/assignments";

type ApiStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

type Assignment = {
  id: string;
  title: string;
  sectionId?: string;
  subjectId?: string;
  subjectName?: string;
  className: string;
  gradeCode?: string;
  date: string;
  status: ApiStatus;
  maxScore?: number;
  type?: string;
};

type RawAssignment = {
  id: string;
  title: string;
  sectionId?: string;
  subjectId?: string;
  dueDate?: string;
  createdAt?: string;
  status: ApiStatus;
  maxScore?: number;
  type?: string;
};

type Student = {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string;
};

type GradeResult = {
  studentId: string;
  score?: number | null;
};

type GradingRow = {
  studentId: string;
  score: string;
};

export default function TeacherAssessmentsPage() {
  const [profile, setProfile] = useState<MyTeacherProfile | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedSectionId, setSelectedSectionId] = useState<string>("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editType, setEditType] = useState("HOMEWORK");
  const [editDueDate, setEditDueDate] = useState("");
  const [editMaxScore, setEditMaxScore] = useState(100);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [gradingAssignment, setGradingAssignment] = useState<Assignment | null>(null);
  const [gradingStudents, setGradingStudents] = useState<Student[]>([]);
  const [gradingRows, setGradingRows] = useState<GradingRow[]>([]);
  const [gradingLoading, setGradingLoading] = useState(false);
  const [gradingSaving, setGradingSaving] = useState(false);
  const [gradingError, setGradingError] = useState<string | null>(null);
  const [gradingSuccess, setGradingSuccess] = useState(false);

  const [grades, setGrades] = useState<StudentGrade[]>([]);
  const [gradesLoading, setGradesLoading] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);

  useEffect(() => {
    getMyTeacherProfile()
      .then(setProfile)
      .catch(() => setProfile(null));
  }, []);

  useEffect(() => {
    if (!profile) return;
    let isMounted = true;

    const load = async () => {
      setIsLoading(true);
      try {
        const res = await api.get<RawAssignment[]>("/academics/assignments");
        if (!isMounted) return;

        const all = Array.isArray(res.data) ? res.data : [];
        const secIds = new Set(profile.sections.map((s) => s.id));

        const mapped: Assignment[] = [];
        for (const a of all) {
          if (!a.sectionId || !secIds.has(a.sectionId)) continue;
          const section = profile.sections.find((s) => s.id === a.sectionId);
          const subject = profile.subjects.find((s) => s.id === a.subjectId);
          if (!section) continue;
          mapped.push({
            id: a.id,
            title: a.title,
            sectionId: a.sectionId,
            subjectId: a.subjectId,
            subjectName: subject?.name ?? "General",
            className: section.name,
            gradeCode: section.grade?.code,
            date: (a.dueDate || a.createdAt || "").slice(0, 10),
            status: a.status || "DRAFT",
            maxScore: a.maxScore,
            type: a.type,
          });
        }

        setAssignments(mapped);
      } catch {
        // silent
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    load();
    return () => { isMounted = false; };
  }, [profile]);

  const selectedSection = useMemo(
    () => profile?.sections.find((s) => s.id === selectedSectionId) ?? null,
    [profile, selectedSectionId],
  );

  const availableSubjects = useMemo(() => {
    if (!profile || !selectedSection) return profile?.subjects ?? [];
    return profile.subjects.filter((s) => s.gradeId === selectedSection.gradeId);
  }, [profile, selectedSection]);

  const teacherSubjectIds = useMemo(
    () => new Set(profile?.subjects.map((s) => s.id) ?? []),
    [profile],
  );

  const filteredAssignments = useMemo(() => {
    return assignments.filter((a) => {
      if (selectedSectionId && a.sectionId !== selectedSectionId) return false;
      if (teacherSubjectIds.size > 0 && a.subjectId && !teacherSubjectIds.has(a.subjectId)) return false;
      return true;
    });
  }, [assignments, selectedSectionId, teacherSubjectIds]);

  const pendingGrading = useMemo(
    () => filteredAssignments.filter((a) => new Date(a.date + "T23:59:59") <= new Date() && a.status === "PUBLISHED"),
    [filteredAssignments],
  );

  const activeAssignments = useMemo(
    () => filteredAssignments.filter((a) => new Date(a.date + "T23:59:59") > new Date() && a.status === "PUBLISHED"),
    [filteredAssignments],
  );

  const drafts = useMemo(
    () => filteredAssignments.filter((a) => a.status === "DRAFT"),
    [filteredAssignments],
  );
  const archived = useMemo(
    () => filteredAssignments.filter((a) => a.status === "ARCHIVED"),
    [filteredAssignments],
  );

  async function openGrading(a: Assignment) {
    if (!a.sectionId) return;
    setGradingAssignment(a);
    setGradingStudents([]);
    setGradingRows([]);
    setGradingLoading(true);
    setGradingError(null);
    setGradingSuccess(false);

    try {
      const [studsRes, resultsRes] = await Promise.all([
        api.get<Student[]>(`/academics/students?sectionId=${a.sectionId}`),
        api.get<GradeResult[]>(`/academics/assignments/${a.id}/results`),
      ]);
      const studs = Array.isArray(studsRes.data) ? studsRes.data : [];
      const existing = Array.isArray(resultsRes.data) ? resultsRes.data : [];
      const resultMap = new Map(existing.map((r) => [r.studentId, r]));
      setGradingStudents(studs);
      setGradingRows(
        studs.map((s) => ({
          studentId: s.id,
          score: resultMap.has(s.id) ? String(resultMap.get(s.id)!.score ?? "") : "",
        })),
      );
    } catch {
      setGradingError("Failed to load students.");
    } finally {
      setGradingLoading(false);
    }
  }

  async function saveGrades() {
    if (!gradingAssignment) return;
    setGradingSaving(true);
    setGradingError(null);
    setGradingSuccess(false);

    const items = gradingRows
      .filter((r) => r.score.trim() !== "")
      .map((r) => ({
        studentId: r.studentId,
        score: parseFloat(r.score),
        status: "GRADED" as const,
      }))
      .filter((r) => !isNaN(r.score));

    try {
      await api.post(`/academics/assignments/${gradingAssignment.id}/results`, { items });
      setGradingSuccess(true);
      setTimeout(() => {
        setGradingSuccess(false);
        setGradingAssignment(null);
      }, 1200);
    } catch {
      setGradingError("Failed to save grades.");
    } finally {
      setGradingSaving(false);
    }
  }

  async function deleteAssignment(a: Assignment) {
    if (!window.confirm(`Delete "${a.title}"?`)) return;
    try {
      await api.delete(`/academics/assignments/${a.id}`);
      setAssignments((prev) => prev.filter((x) => x.id !== a.id));
    } catch {
      /* ignore */
    }
  }



  function openEdit(a: Assignment) {
    setEditingAssignment(a);
    setEditTitle(a.title);
    setEditType(a.type || "HOMEWORK");
    setEditDueDate(a.date);
    setEditMaxScore(a.maxScore ?? 100);
    setEditError(null);
  }

  async function handleUpdateAssignment() {
    if (!editingAssignment || !editTitle.trim() || !editDueDate) return;
    setEditSubmitting(true);
    setEditError(null);
    try {
      await api.patch(`/academics/assignments/${editingAssignment.id}`, {
        title: editTitle.trim(),
        type: editType,
        dueDate: new Date(editDueDate).toISOString(),
        maxScore: editMaxScore,
      });
      setEditingAssignment(null);
      const res = await api.get<RawAssignment[]>("/academics/assignments");
      const all = Array.isArray(res.data) ? res.data : [];
      const secIds = new Set(profile!.sections.map((s) => s.id));
      const mapped: Assignment[] = [];
      for (const a of all) {
        if (!a.sectionId || !secIds.has(a.sectionId)) continue;
        const section = profile!.sections.find((s) => s.id === a.sectionId);
        const subject = profile!.subjects.find((s) => s.id === a.subjectId);
        if (!section) continue;
        mapped.push({
          id: a.id,
          title: a.title,
          sectionId: a.sectionId,
          subjectId: a.subjectId,
          subjectName: subject?.name ?? "General",
          className: section.name,
          gradeCode: section.grade?.code,
          date: (a.dueDate || a.createdAt || "").slice(0, 10),
          status: a.status || "DRAFT",
          maxScore: a.maxScore,
          type: a.type,
        });
      }
      setAssignments(mapped);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Failed to update assignment.");
    } finally {
      setEditSubmitting(false);
    }
  }

  // Change an assignment's lifecycle status (draft → published → archived).
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);
  async function changeStatus(a: Assignment, status: ApiStatus) {
    setStatusBusyId(a.id);
    try {
      await api.patch(`/academics/assignments/${a.id}`, { status });
      // Update in place — avoids a full refetch and keeps the section filter.
      setAssignments((prev) =>
        prev.map((x) => (x.id === a.id ? { ...x, status } : x)),
      );
    } catch {
      // no-op; the row keeps its previous status
    } finally {
      setStatusBusyId(null);
    }
  }

  async function loadGrades() {
    if (!selectedSectionId || !selectedSubjectId) return;
    setGradesLoading(true);
    try {
      const [gradesRes, studentsRes] = await Promise.all([
        api.get<StudentGrade[]>("/academics/grades", { sectionId: selectedSectionId, subjectId: selectedSubjectId }),
        api.get<{ data?: { items?: Student[]; data?: Student[] } | Student[] }>("/students", { sectionId: selectedSectionId, page: 1, limit: 200 }),
      ]);
      const raw = studentsRes.data;
      const inner = raw?.data;
      const list: Student[] = Array.isArray(inner)
        ? inner
        : Array.isArray(raw)
        ? raw
        : [];
      setStudents(list);
      setGrades(Array.isArray(gradesRes.data) ? gradesRes.data : []);
    } catch {
      setGrades([]);
      setStudents([]);
    } finally {
      setGradesLoading(false);
    }
  }

  const handleTabChange = (tab: "assignments" | "grades") => {
    setActiveTab(tab);
    if (tab === "grades" && selectedSubjectId) {
      loadGrades();
    }
  };

  const [activeTab, setActiveTab] = useState<"assignments" | "grades">("assignments");

  if (isLoading) {
    return (
      <div className="space-y-4 p-4 sm:p-6">
        <TableSkeleton columns={6} minWidth="640px" />
      </div>
    );
  }

  if (!profile || profile.sections.length === 0) {
    return (
      <div className="space-y-4 p-4 sm:p-6">
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">My Assignments</h1>
        <SketchCard className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="body-font text-xs font-semibold text-amber-800">
            You are not assigned to any classes yet. Ask an administrator to assign your
            classrooms and subjects before creating assessments.
          </p>
        </SketchCard>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">My Assignments</h1>
        <p className="body-font mt-0.5 text-sm text-zinc-500">
          Select a class, then manage assignments and grades.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[...profile.sections].sort((a, b) => a.name.localeCompare(b.name)).map((s) => {
          const classActive = assignments.filter(
            (a) => a.sectionId === s.id && a.status === "PUBLISHED" && new Date(a.date + "T23:59:59") > new Date(),
          ).length;
          const classPending = assignments.filter(
            (a) => a.sectionId === s.id && a.status === "PUBLISHED" && new Date(a.date + "T23:59:59") <= new Date(),
          ).length;
          const isSelected = selectedSectionId === s.id;

          return (
            <button
              key={s.id}
              onClick={() => {
                setSelectedSectionId(s.id);
                const subjectsInClass = profile.subjects.filter((sub) => sub.gradeId === s.gradeId);
                setSelectedSubjectId(subjectsInClass.length > 0 ? subjectsInClass[0].id : "");
              }}
              className={`text-left rounded-xl border p-4 transition-colors ${
                isSelected
                  ? "border-[#427AB5] bg-[#EEF4FB]"
                  : "border-zinc-200 bg-white hover:border-[#427AB5]/40"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                    {s.grade?.code ? `${s.grade.code} ` : ""}{s.name}
                  </h3>
                  <p className="body-font text-[11px] text-zinc-500 mt-0.5">
                    {s.grade?.name ?? "—"}
                    {s.isPrimary ? " · Class teacher" : ""}
                  </p>
                </div>
                {isSelected && (
                  <span className="shrink-0 rounded-full bg-[#427AB5] px-2 py-0.5 body-font text-[10px] font-semibold text-white">
                    Selected
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-center gap-3">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 body-font text-[10px] font-semibold text-emerald-700">
                  {classActive} active
                </span>
                {classPending > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 body-font text-[10px] font-semibold text-amber-700">
                    {classPending} pending grading
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {selectedSectionId && selectedSection && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
                {selectedSection.grade?.code}{selectedSection.name}
              </h2>
              <p className="body-font text-xs text-zinc-500 mt-0.5">
                {filteredAssignments.length} assignment{filteredAssignments.length !== 1 ? "s" : ""}
              </p>
            </div>
            <button
              onClick={() => setShowCreateForm(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white hover:bg-zinc-800"
            >
              <Plus size={13} /> New Assignment
            </button>
          </div>

          <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
            <button
              onClick={() => handleTabChange("assignments")}
              className={`px-4 py-2 body-font text-xs font-semibold transition-colors ${activeTab === "assignments" ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50"}`}
            >
              Assignments
            </button>
            <button
              onClick={() => handleTabChange("grades")}
              className={`px-4 py-2 body-font text-xs font-semibold transition-colors ${activeTab === "grades" ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50"}`}
            >
              Grades
            </button>
          </div>

          {activeTab === "grades" && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedSubjectId}
                onChange={(e) => {
                  setSelectedSubjectId(e.target.value);
                  if (e.target.value) {
                    setTimeout(() => loadGrades(), 0);
                  } else {
                    setGrades([]);
                    setStudents([]);
                  }
                }}
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 focus:border-zinc-400"
              >
                <option value="">Select a subject…</option>
                {availableSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeTab === "assignments" ? (
            <SketchCard className="border border-zinc-200/70 bg-white">
              {pendingGrading.length === 0 && activeAssignments.length === 0 && drafts.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="body-font text-sm text-zinc-600">No assignments for this selection.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full body-font text-sm text-left">
                    <thead>
                      <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                        <th className="px-4 py-3">Title</th>
                        <th className="px-4 py-3">Subject</th>
                        <th className="px-4 py-3">Due Date</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 w-48" />
                      </tr>
                    </thead>
                    <tbody>
                      {pendingGrading.map((a) => (
                        <tr key={a.id} className="border-b border-zinc-100 bg-amber-50/30">
                          <td className="px-4 py-3 font-semibold text-[#1A1020]">{a.title}</td>
                          <td className="px-4 py-3 text-zinc-500">{a.subjectName}</td>
                          <td className="px-4 py-3 text-zinc-600">{new Date(a.date).toLocaleDateString("en-GB")}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 body-font text-[11px] font-semibold text-amber-700">
                              Pending Grading
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => openGrading(a)}
                              className="body-font text-[11px] font-semibold text-emerald-700 border border-emerald-200 bg-emerald-50 rounded-lg px-2 py-1 hover:bg-emerald-100 transition-colors"
                            >
                              Grade
                            </button>
                          </td>
                        </tr>
                      ))}
                      {activeAssignments.map((a) => (
                        <tr key={a.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors">
                          <td className="px-4 py-3 font-semibold text-[#1A1020]">{a.title}</td>
                          <td className="px-4 py-3 text-zinc-500">{a.subjectName}</td>
                          <td className="px-4 py-3 text-zinc-600">{new Date(a.date).toLocaleDateString("en-GB")}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 body-font text-[11px] font-semibold text-emerald-700">
                              Active
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <button
                                disabled={statusBusyId === a.id}
                                onClick={() => changeStatus(a, "ARCHIVED")}
                                className="body-font text-[11px] font-semibold text-zinc-600 border border-zinc-200 bg-zinc-50 rounded-lg px-2 py-1 hover:bg-zinc-100 transition-colors disabled:opacity-50"
                              >
                                Archive
                              </button>
                              <button
                                onClick={() => openEdit(a)}
                                className="body-font text-[11px] font-semibold text-[#406AAF] border border-[#CFE1F7] bg-[#EEF4FB] rounded-lg px-2 py-1 hover:bg-[#d4e8f8] transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteAssignment(a)}
                                className="body-font text-[11px] font-semibold text-rose-600 border border-rose-200 bg-rose-50 rounded-lg px-2 py-1 hover:bg-rose-100 transition-colors"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {drafts.map((a) => (
                        <tr key={a.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors">
                          <td className="px-4 py-3 font-semibold text-[#1A1020]">{a.title}</td>
                          <td className="px-4 py-3 text-zinc-500">{a.subjectName}</td>
                          <td className="px-4 py-3 text-zinc-600">{new Date(a.date).toLocaleDateString("en-GB")}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 body-font text-[11px] font-semibold text-zinc-600">
                              Draft
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <button
                                disabled={statusBusyId === a.id}
                                onClick={() => changeStatus(a, "PUBLISHED")}
                                className="body-font text-[11px] font-semibold text-emerald-700 border border-emerald-200 bg-emerald-50 rounded-lg px-2 py-1 hover:bg-emerald-100 transition-colors disabled:opacity-50"
                              >
                                Publish
                              </button>
                              <button
                                onClick={() => openEdit(a)}
                                className="body-font text-[11px] font-semibold text-[#406AAF] border border-[#CFE1F7] bg-[#EEF4FB] rounded-lg px-2 py-1 hover:bg-[#d4e8f8] transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteAssignment(a)}
                                className="body-font text-[11px] font-semibold text-rose-600 border border-rose-200 bg-rose-50 rounded-lg px-2 py-1 hover:bg-rose-100 transition-colors"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {archived.map((a) => (
                        <tr key={a.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors opacity-70">
                          <td className="px-4 py-3 font-semibold text-[#1A1020]">{a.title}</td>
                          <td className="px-4 py-3 text-zinc-500">{a.subjectName}</td>
                          <td className="px-4 py-3 text-zinc-600">{new Date(a.date).toLocaleDateString("en-GB")}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 body-font text-[11px] font-semibold text-zinc-500">
                              Archived
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <button
                                disabled={statusBusyId === a.id}
                                onClick={() => changeStatus(a, "DRAFT")}
                                className="body-font text-[11px] font-semibold text-[#406AAF] border border-[#CFE1F7] bg-[#EEF4FB] rounded-lg px-2 py-1 hover:bg-[#d4e8f8] transition-colors disabled:opacity-50"
                              >
                                Restore
                              </button>
                              <button
                                onClick={() => deleteAssignment(a)}
                                className="body-font text-[11px] font-semibold text-rose-600 border border-rose-200 bg-rose-50 rounded-lg px-2 py-1 hover:bg-rose-100 transition-colors"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SketchCard>
          ) : (
            <SketchCard className="border border-zinc-200/70 bg-white">
              {gradesLoading ? (
                <div className="py-8 text-center">
                  <p className="body-font text-sm text-zinc-400">Loading grades…</p>
                </div>
              ) : grades.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="body-font text-sm text-zinc-600">No grades posted yet.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full body-font text-sm text-left">
                    <thead>
                      <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                        <th className="px-4 py-3">Student</th>
                        <th className="px-4 py-3">Student ID</th>
                        <th className="px-4 py-3">Grade</th>
                        <th className="px-4 py-3">Comment</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grades.map((g) => {
                        const student = students.find((s) => s.id === g.studentId);
                        return (
                          <tr key={g.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors">
                            <td className="px-4 py-3 font-semibold text-[#1A1020]">
                              {student ? `${student.firstName} ${student.lastName}` : ''}
                            </td>
                            <td className="px-4 py-3 text-zinc-500 font-mono text-xs">
                              {student?.studentId ?? ''}
                            </td>
                            <td className="px-4 py-3 text-zinc-600">{g.percentage ?? '—'}%</td>
                            <td className="px-4 py-3 text-zinc-500">{g.comment ?? "—"}</td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 body-font text-[11px] font-semibold text-emerald-700">
                                Posted
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </SketchCard>
          )}
        </div>
      )}

      {/* Create Assignment Inline Form */}
      {showCreateForm && selectedSection && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 p-4 sm:p-8">
          <SketchCard className="w-full max-w-lg rounded-2xl bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="atlas-font text-base font-black text-[#1A1020]">
                New Assignment — {selectedSection.grade?.code}{selectedSection.name}
              </h3>
              <button onClick={() => setShowCreateForm(false)} className="text-zinc-400 hover:text-zinc-600">
                <ArrowLeft size={16} />
              </button>
            </div>

            <CreateAssignmentForm
              sectionId={selectedSectionId}
              gradeId={selectedSection.gradeId ?? ""}
              subjects={availableSubjects}
              onCancel={() => setShowCreateForm(false)}
              onCreated={async () => {
                setShowCreateForm(false);
                const res = await api.get<RawAssignment[]>("/academics/assignments");
                const all = Array.isArray(res.data) ? res.data : [];
                const secIds = new Set(profile!.sections.map((s) => s.id));
                const mapped: Assignment[] = [];
                for (const a of all) {
                  if (!a.sectionId || !secIds.has(a.sectionId)) continue;
                  const section = profile!.sections.find((s) => s.id === a.sectionId);
                  const subject = profile!.subjects.find((s) => s.id === a.subjectId);
                  if (!section) continue;
                  mapped.push({
                    id: a.id,
                    title: a.title,
                    sectionId: a.sectionId,
                    subjectId: a.subjectId,
                    subjectName: subject?.name ?? "General",
                    className: section.name,
                    gradeCode: section.grade?.code,
                    date: (a.dueDate || a.createdAt || "").slice(0, 10),
                    status: a.status || "DRAFT",
                    maxScore: a.maxScore,
                    type: a.type,
                  });
                }
                setAssignments(mapped);
              }}
            />
          </SketchCard>
        </div>
      )}

      {/* Edit Assignment Modal */}
      {editingAssignment && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 p-4 sm:p-8">
          <SketchCard className="w-full max-w-lg rounded-2xl bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="atlas-font text-base font-black text-[#1A1020]">
                Edit Assignment
              </h3>
              <button onClick={() => setEditingAssignment(null)} className="text-zinc-400 hover:text-zinc-600">
                <ArrowLeft size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Title *</span>
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">Type</span>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                  >
                    {["HOMEWORK", "CLASSWORK", "QUIZ", "TEST", "PROJECT", "EXAM"].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">Due date *</span>
                  <input
                    type="date"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Max score</span>
                <input
                  type="number"
                  min={1}
                  value={editMaxScore}
                  onChange={(e) => setEditMaxScore(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                />
              </label>

              {editError && <p className="body-font text-xs font-semibold text-rose-600">{editError}</p>}

              <div className="mt-4 flex justify-end gap-2">
                <button
                  onClick={() => setEditingAssignment(null)}
                  className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateAssignment}
                  disabled={editSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
                >
                  {editSubmitting ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </div>
          </SketchCard>
        </div>
      )}

      {/* Grading Modal */}
      {gradingAssignment && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 p-4 sm:p-8">
          <SketchCard className="w-full max-w-2xl rounded-2xl bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="atlas-font text-base font-black text-[#1A1020]">Grade: {gradingAssignment.title}</h3>
                <p className="body-font text-xs text-zinc-500 mt-0.5">
                  Max score: {gradingAssignment.maxScore ?? 100} · {gradingAssignment.className}
                </p>
              </div>
              <button onClick={() => setGradingAssignment(null)} className="text-zinc-400 hover:text-zinc-600">
                <ArrowLeft size={16} />
              </button>
            </div>

            {gradingLoading ? (
              <p className="body-font text-sm text-zinc-400 py-6 text-center">Loading students…</p>
            ) : gradingStudents.length === 0 ? (
              <p className="body-font text-sm text-zinc-400 py-6 text-center">No students found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full body-font text-xs">
                  <thead>
                    <tr className="text-left text-zinc-400 border-b border-zinc-100">
                      <th className="px-3 py-2.5 font-medium">Student</th>
                      <th className="px-3 py-2.5 font-medium">ID</th>
                      <th className="px-3 py-2.5 font-medium">Score (0–{gradingAssignment.maxScore ?? 100})</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gradingStudents.map((student, idx) => (
                      <tr key={student.id} className="border-t border-zinc-100 text-[#1A1020] hover:bg-zinc-50">
                        <td className="px-3 py-2 font-semibold">{student.firstName} {student.lastName}</td>
                        <td className="px-3 py-2 text-zinc-500">{student.studentId}</td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min={0}
                            max={gradingAssignment.maxScore ?? 100}
                            step={0.5}
                            value={gradingRows[idx]?.score ?? ""}
                            onChange={(e) => {
                              setGradingRows((prev) => {
                                const next = [...prev];
                                next[idx] = { ...next[idx], score: e.target.value };
                                return next;
                              });
                            }}
                            placeholder="—"
                            className="w-20 rounded-lg border border-zinc-200 px-2 py-1.5 body-font text-xs outline-none focus:border-[#427AB5] text-center"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {gradingError && <p className="body-font text-xs font-semibold text-rose-600 mt-3">{gradingError}</p>}
            {gradingSuccess && <p className="body-font text-xs font-semibold text-emerald-600 mt-3">Grades saved!</p>}

            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setGradingAssignment(null)}
                className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50"
              >
                Close
              </button>
              <button
                onClick={saveGrades}
                disabled={gradingSaving || gradingLoading || gradingStudents.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
              >
                Save Grades
              </button>
            </div>
          </SketchCard>
        </div>
      )}
    </div>
  );
}

function CreateAssignmentForm({
  sectionId,
  gradeId,
  subjects,
  onCancel,
  onCreated,
}: {
  sectionId: string;
  gradeId: string;
  subjects: { id: string; name: string; code: string }[];
  onCancel: () => void;
  onCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState("HOMEWORK");
  const [dueDate, setDueDate] = useState("");
  const [maxScore, setMaxScore] = useState(100);
  const [subjectId, setSubjectId] = useState(() => subjects[0]?.id ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const types = ["HOMEWORK", "CLASSWORK", "QUIZ", "TEST", "PROJECT", "EXAM"];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.post("/academics/assignments", {
        title: title.trim(),
        type,
        dueDate: new Date(dueDate).toISOString(),
        gradeId,
        sectionId,
        subjectId: subjectId || undefined,
        maxScore,
        status: "DRAFT",
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create assignment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block space-y-1">
        <span className="body-font text-[11px] text-zinc-500">Title *</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Chapter 3 Algebra Exercise"
          className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
          required
        />
      </label>

      {subjects.length > 0 && (
        <label className="block space-y-1">
          <span className="body-font text-[11px] text-zinc-500">Subject</span>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
          >
            <option value="">No subject</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
            ))}
          </select>
        </label>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="body-font text-[11px] text-zinc-500">Type</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
          >
            {types.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="body-font text-[11px] text-zinc-500">Due date *</span>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
            required
          />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="body-font text-[11px] text-zinc-500">Max score</span>
        <input
          type="number"
          min={1}
          value={maxScore}
          onChange={(e) => setMaxScore(Number(e.target.value))}
          className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
        />
      </label>

      {error && <p className="body-font text-xs font-semibold text-rose-600">{error}</p>}

      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
        >
          Create Assignment
        </button>
      </div>
    </form>
  );
}
