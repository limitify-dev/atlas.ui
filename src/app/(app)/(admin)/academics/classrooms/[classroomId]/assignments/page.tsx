"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, FileText, BarChart3, Plus, CalendarDays, ClipboardList, Pencil, Trash2, X } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import AssignmentForm from "@/components/admin/academics/shared/AssignmentForm";
import { api } from "@/lib/api";
import type { Section, Subject } from "@/lib/classrooms";
import type { Student } from "@/lib/students";
import type { Assignment, StudentGrade } from "@/lib/assignments";
import { updateAssignment } from "@/lib/assignments";

type Tab = "assignments" | "grades";

function normalizeTerm(raw?: string): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (/^term\s*1$/i.test(trimmed) || /^t1$/i.test(trimmed) || trimmed === "1") return "Term 1";
  if (/^term\s*2$/i.test(trimmed) || /^t2$/i.test(trimmed) || trimmed === "2") return "Term 2";
  if (/^term\s*3$/i.test(trimmed) || /^t3$/i.test(trimmed) || trimmed === "3") return "Term 3";
  return trimmed;
}

interface SectionWithGrade extends Section {
  grade?: { code?: string; id?: string };
}

interface TeacherAlignmentResponse {
  subjectIds: string[];
}

export default function ClassroomAssignmentsPage({
  params,
}: {
  params: Promise<{ classroomId: string }>;
}) {
  const searchParams = useSearchParams();
  const promotionId = searchParams.get("promotionId") ?? "";

  const [classroomId, setClassroomId] = useState<string>("");
  const [section, setSection] = useState<SectionWithGrade | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [grades, setGrades] = useState<StudentGrade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editType, setEditType] = useState<Assignment["type"]>("HOMEWORK");
  const [editDueDate, setEditDueDate] = useState("");
  const [editMaxScore, setEditMaxScore] = useState(100);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("assignments");
  const [subjectId, setSubjectId] = useState<string>("");
  const [term, setTerm] = useState<string>("");

  useEffect(() => {
    params.then(({ classroomId: id }) => setClassroomId(id));
  }, [params]);

  useEffect(() => {
    if (!classroomId) return;
    let isMounted = true;

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // Get current academic timeline to find active term
        const timelineRes = await api.get<Record<string, { term?: string } | null>>("/academics/timelines/current-status");
        const currentTermValue = timelineRes.data?.TERM?.term;

        const studentQuery: Record<string, string | number | undefined> = {
          sectionId: classroomId,
          page: 1,
          limit: 200,
        };
        if (promotionId) studentQuery.promotionId = promotionId;

        const [sectionRes, studentsRes] = await Promise.all([
          api.get<SectionWithGrade>(`/sections/${classroomId}`),
          api.get<Student[]>("/students", studentQuery),
        ]);
        if (!isMounted) return;

        const sectionData = sectionRes.data;
        setSection(sectionData);

        // Load subjects for this grade, filter out "General" and only keep teacher's subjects
        const sectionGradeId = sectionData?.grade?.id;
        if (sectionGradeId) {
          const subjRes = await api.get<Subject[]>("/subjects", { gradeId: sectionGradeId });
          const rawSubjects = (subjRes.data || []).filter((s) => s.name !== "General");
          
          // Get teacher's aligned subjects for this section
          const teacherRes = await api.get<TeacherAlignmentResponse>("/academics/teacher-alignments/me/subjects", { sectionId: classroomId });
          if (teacherRes.data?.subjectIds?.length) {
            const alignedSubjects = rawSubjects.filter((s) => teacherRes.data.subjectIds.includes(s.id));
            setSubjects(alignedSubjects);
            // Auto-select first subject if teacher has subjects assigned
            if (alignedSubjects.length > 0 && !subjectId) {
              setSubjectId(alignedSubjects[0].id);
            }
          } else {
            setSubjects(rawSubjects);
          }

          // Set default term from academic timeline
          if (currentTermValue) {
            setTerm(normalizeTerm(currentTermValue));
          }
        }

        const raw = studentsRes.data as unknown as {
          data?: { items?: Student[]; data?: Student[] } | Student[];
        };
        const inner = raw?.data ?? raw;
        const list: Student[] = Array.isArray(inner)
          ? inner
          : ((inner as { items?: Student[]; data?: Student[] })?.items ?? (inner as { items?: Student[]; data?: Student[] })?.data ?? []);
        setStudents(list);
      } catch (err) {
        if (!isMounted) return;
        setError(
          err instanceof Error ? err.message : "Failed to load classroom",
        );
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchData();
    return () => {
      isMounted = false;
    };
  }, [classroomId, promotionId]);

  useEffect(() => {
    if (!classroomId || !subjectId) return;

    const fetchAssignmentsAndGrades = async () => {
      try {
        const [assignmentsRes, gradesRes] = await Promise.all([
          api.get<Assignment[]>("/academics/assignments", { sectionId: classroomId, subjectId }),
          api.get<StudentGrade[]>("/academics/grades", { sectionId: classroomId, subjectId, term }),
        ]);
        setAssignments(assignmentsRes.data || []);
        setGrades(gradesRes.data || []);
      } catch (err) {
        console.error("Failed to load assignments/grades", err);
      }
    };

    fetchAssignmentsAndGrades();
  }, [classroomId, subjectId, term]);

  const backHref = promotionId
    ? `/academics/classrooms?promotionId=${promotionId}`
    : "/academics/classrooms";

  function openEdit(a: Assignment) {
    setEditingAssignment(a);
    setEditTitle(a.title);
    setEditType(a.type);
    setEditDueDate(a.dueDate.slice(0, 10));
    setEditMaxScore(a.maxScore ?? 100);
    setEditError(null);
  }

  async function handleUpdateAssignment() {
    if (!editingAssignment || !editTitle.trim() || !editDueDate) return;
    setEditSubmitting(true);
    setEditError(null);
    try {
      await updateAssignment(editingAssignment.id, {
        title: editTitle.trim(),
        type: editType,
        dueDate: new Date(editDueDate).toISOString(),
        maxScore: editMaxScore,
      });
      setEditingAssignment(null);
      if (classroomId && subjectId) {
        const res = await api.get<Assignment[]>("/academics/assignments", { sectionId: classroomId, subjectId });
        setAssignments(res.data || []);
      }
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Failed to update assignment.");
    } finally {
      setEditSubmitting(false);
    }
  }

  async function handleDeleteAssignment(a: Assignment) {
    if (!window.confirm(`Delete "${a.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/academics/assignments/${a.id}`);
      setAssignments((prev) => prev.filter((x) => x.id !== a.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete assignment.");
    }
  }

  const gradeCode = section?.grade?.code ?? "";
  const classroomName = gradeCode ? `${gradeCode}${section?.name ?? ""}` : section?.name ?? "";

  const activeAssignments = useMemo(() =>
    assignments.filter(a => new Date(a.dueDate) > new Date() && a.status === "PUBLISHED")
  , [assignments]);

  const pendingGrading = useMemo(() =>
    assignments.filter(a => new Date(a.dueDate) <= new Date() && a.status === "PUBLISHED")
  , [assignments]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900">
          <ArrowLeft size={14} /> Back to Classrooms
        </Link>
        <p className="text-sm text-zinc-400">Loading...</p>
      </div>
    );
  }

  if (error || !section) {
    return (
      <div className="space-y-4">
        <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900">
          <ArrowLeft size={14} /> Back to Classrooms
        </Link>
        <p className="text-sm text-zinc-600">{error ?? "Classroom not found."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900">
        <ArrowLeft size={14} /> Back to Classrooms
      </Link>

      <AcademicsSectionHeader
        title={classroomName}
        subtitle={`Manage assignments and grades for ${classroomName}.`}
        breadcrumbs={["Academics", "Classrooms", classroomName, "Assignments & Grades"]}
      />

      {/* Subject Selector - Required, no placeholder, auto-selected based on teacher alignment */}
      {subjects.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 focus:border-zinc-400"
              required
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
              {(["Term 1", "Term 2", "Term 3"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTerm(t)}
                  className={`px-3 py-2 body-font text-xs font-semibold transition-colors ${
                    term === t
                      ? "bg-[#427AB5] text-white"
                      : "bg-white text-zinc-500 hover:bg-zinc-50"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
      )}

      {/* Tab Navigation */}
      <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
        <button
          onClick={() => setActiveTab("assignments")}
          className={`px-4 py-2 body-font text-xs font-semibold transition-colors ${activeTab === "assignments" ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50"}`}
        >
          <FileText size={12} className="inline mr-1.5" />
          Assignments
        </button>
        <button
          onClick={() => setActiveTab("grades")}
          className={`px-4 py-2 body-font text-xs font-semibold transition-colors ${activeTab === "grades" ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50"}`}
        >
          <BarChart3 size={12} className="inline mr-1.5" />
          Grades
        </button>
      </div>

      {activeTab === "assignments" ? (
        <div className="space-y-4">
          {/* Assignment Quick Stats */}
          <div className="grid gap-3 sm:grid-cols-3">
            {pendingGrading.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
                <CalendarDays size={16} className="text-amber-700 shrink-0" />
                <div>
                  <p className="body-font text-sm font-semibold text-amber-800">{pendingGrading.length} Need Grading</p>
                  <p className="body-font text-xs text-amber-700 mt-0.5">Due date passed</p>
                </div>
              </div>
            )}
            {activeAssignments.length > 0 && (
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 flex items-start gap-3">
                <ClipboardList size={16} className="text-zinc-600 shrink-0" />
                <div>
                  <p className="body-font text-sm font-semibold text-zinc-800">{activeAssignments.length} Active</p>
                  <p className="body-font text-xs text-zinc-600 mt-0.5">Pending due date</p>
                </div>
              </div>
            )}
          </div>

          {/* Create Assignment Button */}
          <div className="flex justify-between items-center">
            <h2 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">Assignment Queue</h2>
            <button
              disabled={!subjectId}
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
            >
              <Plus size={13} /> Create Assignment
            </button>
          </div>

          {/* Assignment List */}
          <SketchCard className="border border-zinc-200/70 bg-white">
            {subjects.length === 0 ? (
              <div className="py-8 text-center">
                <p className="body-font text-sm text-zinc-600">No subjects assigned for this classroom.</p>
              </div>
            ) : activeAssignments.length === 0 && pendingGrading.length === 0 ? (
              <div className="py-8 text-center">
                <p className="body-font text-sm text-zinc-600">No assignments yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full body-font text-sm text-left">
                  <thead>
                    <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                      <th className="px-4 py-3">Title</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 w-36" />
                    </tr>
                  </thead>
                  <tbody>
                    {pendingGrading.map((a) => (
                      <tr key={a.id} className="border-b border-zinc-100 bg-amber-50/30">
                        <td className="px-4 py-3 font-semibold text-[#1A1020]">{a.title}</td>
                        <td className="px-4 py-3 text-zinc-500 capitalize">{a.type?.toLowerCase() || "—"}</td>
                        <td className="px-4 py-3 text-zinc-600">{new Date(a.dueDate).toLocaleDateString("en-GB")}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 body-font text-[11px] font-semibold text-amber-700">
                            Pending Grading
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => openEdit(a)}
                              className="body-font text-[11px] font-semibold text-[#406AAF] border border-[#CFE1F7] bg-[#EEF4FB] rounded-lg px-2 py-1 hover:bg-[#d4e8f8] transition-colors"
                            >
                              <Pencil size={10} className="inline mr-0.5" /> Edit
                            </button>
                            <button
                              onClick={() => handleDeleteAssignment(a)}
                              className="body-font text-[11px] font-semibold text-rose-600 border border-rose-200 bg-rose-50 rounded-lg px-2 py-1 hover:bg-rose-100 transition-colors"
                            >
                              <Trash2 size={10} className="inline mr-0.5" /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {activeAssignments.map((a) => (
                      <tr key={a.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors">
                        <td className="px-4 py-3 font-semibold text-[#1A1020]">{a.title}</td>
                        <td className="px-4 py-3 text-zinc-500 capitalize">{a.type?.toLowerCase() || "—"}</td>
                        <td className="px-4 py-3 text-zinc-600">{new Date(a.dueDate).toLocaleDateString("en-GB")}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 body-font text-[11px] font-semibold text-zinc-600">
                            Active
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => openEdit(a)}
                              className="body-font text-[11px] font-semibold text-[#406AAF] border border-[#CFE1F7] bg-[#EEF4FB] rounded-lg px-2 py-1 hover:bg-[#d4e8f8] transition-colors"
                            >
                              <Pencil size={10} className="inline mr-0.5" /> Edit
                            </button>
                            <button
                              onClick={() => handleDeleteAssignment(a)}
                              className="body-font text-[11px] font-semibold text-rose-600 border border-rose-200 bg-rose-50 rounded-lg px-2 py-1 hover:bg-rose-100 transition-colors"
                            >
                              <Trash2 size={10} className="inline mr-0.5" /> Delete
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
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">Grade Sheet</h2>
            <button
              disabled={!subjectId}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
            >
              <Plus size={13} /> Post Grade
            </button>
          </div>

          <SketchCard className="border border-zinc-200/70 bg-white">
            {subjects.length === 0 ? (
              <div className="py-8 text-center">
                <p className="body-font text-sm text-zinc-600">No subjects assigned for this classroom.</p>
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
                          <td className="px-4 py-3 text-zinc-600">{g.percentage}%</td>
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
        </div>
      )}

      {/* Assignment Creation Form */}
      <AssignmentForm
        sectionId={classroomId}
        subjectId={subjectId}
        term={term}
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        onSuccess={() => {
          if (classroomId && subjectId) {
            api.get<Assignment[]>("/academics/assignments", { sectionId: classroomId, subjectId })
              .then(res => setAssignments(res.data || []));
          }
        }}
      />

      {/* Edit Assignment Modal */}
      {editingAssignment && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 p-4 sm:p-8">
          <SketchCard className="w-full max-w-lg rounded-2xl bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="atlas-font text-base font-black text-[#1A1020]">
                Edit Assignment
              </h3>
              <button onClick={() => setEditingAssignment(null)} className="text-zinc-400 hover:text-zinc-600">
                <X size={16} />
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
                    onChange={(e) => setEditType(e.target.value as Assignment["type"])}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                  >
                    {(["HOMEWORK", "CLASSWORK", "QUIZ", "TEST", "PROJECT", "EXAM"] as const).map((t) => (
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
    </div>
  );
}